from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status

from .models import User, Complaint
from .serializers import RegisterSerializer, UserSerializer, ComplaintSerializer
from .ai_service import classify_complaint


ADMIN_EMAIL = 'admin123@gmail.com'
ADMIN_PASSWORD = 'Admin@123'


def _get_auth_context(request):
    """
    Parse Authorization Bearer token and return (user_or_None, role_or_None).
    Supports:
      - 'admin-token' -> (None, 'admin')
      - 'admin-tok-{id}-{email}' -> (User, 'admin')
      - 'tok-{id}-{email}' -> (User, user.role)
    """
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '').strip() if auth_header.startswith('Bearer ') else ''
    if not token:
        return None, None

    if token == 'admin-token':
        return None, 'admin'

    if token.startswith('admin-tok-'):
        parts = token.split('-', 3)
        if len(parts) == 4:
            try:
                user = User.objects.get(id=int(parts[2]), email=parts[3], role='admin')
                return user, 'admin'
            except (ValueError, User.DoesNotExist):
                return None, None
        return None, None

    if token.startswith('tok-'):
        parts = token.split('-', 2)
        if len(parts) == 3:
            try:
                user = User.objects.get(id=int(parts[1]), email=parts[2])
                return user, user.role
            except (ValueError, User.DoesNotExist):
                return None, None

    return None, None


def _require_auth(request):
    """Return (user, role, error_response). error_response is None if authenticated."""
    user, role = _get_auth_context(request)
    if not role:
        return None, None, Response(
            {'detail': 'Authentication required. Please log in.'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    return user, role, None


def _require_admin(request):
    """Return (user, error_response). Enforces admin role on backend."""
    user, role, err = _require_auth(request)
    if err:
        return None, err
    if role != 'admin':
        return None, Response(
            {'detail': 'Administrator access required.'},
            status=status.HTTP_403_FORBIDDEN
        )
    return user, None


# USER AUTH

@api_view(['POST'])
def register_user(request):

    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(
            {
                'message': 'Account created successfully.',
                'user': UserSerializer(user).data
            },
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def login_user(request):
    """
    Unified login endpoint supporting both Citizen and Admin roles.
    Validates credentials against the database (and built-in admin account)
    and verifies the requested role matches the user's actual role.
    """
    email = (request.data.get('email') or '').lower().strip()
    password = request.data.get('password') or ''
    requested_role = (request.data.get('role') or '').lower().strip()

    if not email or not password:
        return Response(
            {'error': 'Email and password are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check built-in municipal admin credentials first
    if email == ADMIN_EMAIL:
        if password != ADMIN_PASSWORD:
            return Response(
                {'detail': 'Incorrect password. Please try again.'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        if requested_role == 'citizen':
            return Response(
                {'detail': 'This is an Administrator account. Please select the Admin role to log in.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return Response(
            {
                'token': 'admin-token',
                'role': 'admin',
                'user': {'email': ADMIN_EMAIL, 'name': 'Municipal Administrator', 'role': 'admin'}
            },
            status=status.HTTP_200_OK
        )

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response(
            {'detail': 'No account found with that email address.'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    if not user.check_password(password):
        return Response(
            {'detail': 'Incorrect password. Please try again.'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    actual_role = user.role or 'citizen'
    if requested_role and requested_role != actual_role:
        if actual_role == 'citizen':
            return Response(
                {'detail': 'Access denied. This account is registered as a Citizen, not an Administrator.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return Response(
            {'detail': 'This is an Administrator account. Please select the Admin role to log in.'},
            status=status.HTTP_403_FORBIDDEN
        )

    token = f"admin-tok-{user.id}-{user.email}" if actual_role == 'admin' else f"tok-{user.id}-{user.email}"

    return Response(
        {
            'token': token,
            'role': actual_role,
            'user': UserSerializer(user).data
        },
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
def list_users(request):
    _, err = _require_admin(request)
    if err:
        return err

    users = User.objects.all().order_by('-created_at')
    data = []
    for u in users:
        user_data = UserSerializer(u).data
        user_data['complaint_count'] = u.complaints.count()
        data.append(user_data)
    return Response(data)


# ADMIN LOGIN

@api_view(['POST'])
def admin_login(request):

    email = (request.data.get('email') or '').lower().strip()
    password = request.data.get('password') or ''

    if email == ADMIN_EMAIL and password == ADMIN_PASSWORD:
        return Response(
            {
                'token': 'admin-token',
                'role': 'admin',
                'user': {'email': ADMIN_EMAIL, 'name': 'Municipal Administrator', 'role': 'admin'}
            },
            status=status.HTTP_200_OK
        )

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'Invalid admin credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

    if not user.check_password(password):
        return Response({'detail': 'Invalid admin credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

    if user.role != 'admin':
        return Response(
            {'detail': 'Access denied. Citizen accounts cannot access the Admin Portal.'},
            status=status.HTTP_403_FORBIDDEN
        )

    return Response(
        {
            'token': f"admin-tok-{user.id}-{user.email}",
            'role': 'admin',
            'user': UserSerializer(user).data
        },
        status=status.HTTP_200_OK
    )


# COMPLAINTS

@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def complaints_list_create(request):
    """
    GET  /api/complaints/  — list complaints (admins see all; citizens see only their own)
    POST /api/complaints/  — create a new complaint (runs AI classification, accepts file uploads)
    """
    auth_user, role, err = _require_auth(request)
    if err:
        return err

    if request.method == 'GET':
        qs = Complaint.objects.select_related('user').all()

        if role != 'admin':
            # Citizens can only view their own complaints
            qs = qs.filter(user=auth_user)
        else:
            user_id = request.query_params.get('user_id')
            if user_id:
                qs = qs.filter(user_id=user_id)

        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        category_filter = request.query_params.get('category')
        if category_filter:
            qs = qs.filter(category=category_filter)

        priority_filter = request.query_params.get('priority')
        if priority_filter:
            qs = qs.filter(priority=priority_filter)

        serializer = ComplaintSerializer(
            qs, many=True, context={'request': request})
        return Response(serializer.data)

    # POST — create complaint
    if role == 'admin':
        user_id = request.data.get('user_id')
        if not user_id:
            return Response({'error': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
    else:
        user = auth_user

    title = request.data.get('title', '')
    description = request.data.get('description', '')
    ai_result = classify_complaint(title, description)

    user_category = request.data.get('category') or ai_result['category']
    user_priority = request.data.get('priority') or ai_result['priority']

    data = {
        'user': user.id,
        'title': title,
        'description': description,
        'category': user_category,
        'location': request.data.get('location', ''),
        'priority': user_priority,
        'ai_category': ai_result['category'],
        'ai_priority': ai_result['priority'],
        'ai_confidence': ai_result['confidence'],
        'status': 'Pending',
        'admin_notes': '',
    }

    image_file = request.FILES.get('image') or request.data.get('image')
    if image_file:
        data['image'] = image_file

    serializer = ComplaintSerializer(data=data, context={'request': request})
    if serializer.is_valid():
        complaint = serializer.save(
            ai_category=ai_result['category'],
            ai_priority=ai_result['priority'],
            ai_confidence=ai_result['confidence']
        )
        return Response(ComplaintSerializer(complaint, context={'request': request}).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
def complaint_detail(request, pk):
    auth_user, role, err = _require_auth(request)
    if err:
        return err

    try:
        complaint = Complaint.objects.select_related('user').get(pk=pk)
    except Complaint.DoesNotExist:
        return Response({'error': 'Complaint not found.'}, status=status.HTTP_404_NOT_FOUND)

    if role != 'admin' and complaint.user_id != auth_user.id:
        return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

    return Response(ComplaintSerializer(complaint, context={'request': request}).data)


@api_view(['PUT', 'PATCH'])
def complaint_update(request, pk):
    _, err = _require_admin(request)
    if err:
        return err

    try:
        complaint = Complaint.objects.select_related('user').get(pk=pk)
    except Complaint.DoesNotExist:
        return Response({'error': 'Complaint not found.'}, status=status.HTTP_404_NOT_FOUND)

    allowed_fields = ['status', 'priority', 'admin_notes']
    update_data = {k: v for k, v in request.data.items()
                   if k in allowed_fields}

    serializer = ComplaintSerializer(
        complaint, data=update_data, partial=True, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(ComplaintSerializer(complaint, context={'request': request}).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
def complaint_delete(request, pk):
    _, err = _require_admin(request)
    if err:
        return err

    try:
        complaint = Complaint.objects.get(pk=pk)
    except Complaint.DoesNotExist:
        return Response({'error': 'Complaint not found.'}, status=status.HTTP_404_NOT_FOUND)
    complaint.delete()
    return Response({'message': 'Complaint deleted successfully.'}, status=status.HTTP_200_OK)


# STATS

@api_view(['GET'])
def stats(request):
    _, err = _require_admin(request)
    if err:
        return err

    all_complaints = Complaint.objects.all()
    total = all_complaints.count()

    by_category = {}
    for cat, _ in Complaint.CATEGORY_CHOICES:
        by_category[cat] = all_complaints.filter(category=cat).count()

    by_priority = {}
    for pri, _ in Complaint.PRIORITY_CHOICES:
        by_priority[pri] = all_complaints.filter(priority=pri).count()

    # AI-predicted breakdowns
    ai_by_category = {}
    for cat, _ in Complaint.CATEGORY_CHOICES:
        ai_by_category[cat] = all_complaints.filter(ai_category=cat).count()

    ai_by_priority = {}
    for pri, _ in Complaint.PRIORITY_CHOICES:
        ai_by_priority[pri] = all_complaints.filter(ai_priority=pri).count()

    # Average AI confidence across all classified complaints
    classified = all_complaints.exclude(ai_confidence=0.0)
    if classified.exists():
        total_conf = sum(c.ai_confidence for c in classified)
        avg_confidence = round(total_conf / classified.count(), 2)
    else:
        avg_confidence = 0.0

    # AI–human agreement rate: complaints where ai_category == category
    matched = all_complaints.exclude(ai_category='').filter(
        ai_category__isnull=False
    )
    agree_count = sum(1 for c in matched if c.ai_category == c.category)
    ai_match_rate = round((agree_count / matched.count()
                          * 100), 1) if matched.count() > 0 else 0.0

    return Response({
        'total_complaints': total,
        'pending': all_complaints.filter(status='Pending').count(),
        'in_progress': all_complaints.filter(status='In Progress').count(),
        'resolved': all_complaints.filter(status='Resolved').count(),
        'rejected': all_complaints.filter(status='Rejected').count(),
        'by_category': by_category,
        'by_priority': by_priority,
        'ai_by_category': ai_by_category,
        'ai_by_priority': ai_by_priority,
        'avg_confidence': avg_confidence,
        'ai_match_rate': ai_match_rate,
        'total_users': User.objects.count(),
    })
