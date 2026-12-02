from django.urls import path
from .views import (
    register_user,
    login_user,
    list_users,
    admin_login,
    complaints_list_create,
    complaint_detail,
    complaint_update,
    complaint_delete,
    stats,
)
from .chat_view import chat

urlpatterns = [
    path('register/', register_user, name='register'),
    path('login/', login_user, name='login'),
    path('users/', list_users, name='users'),
    path('admin/login/', admin_login, name='admin_login'),
    path('complaints/', complaints_list_create, name='complaints'),
    path('complaints/<int:pk>/', complaint_detail, name='complaint_detail'),
    path('complaints/<int:pk>/update/', complaint_update, name='complaint_update'),
    path('complaints/<int:pk>/delete/', complaint_delete, name='complaint_delete'),
    path('stats/', stats, name='stats'),
    path('chat/', chat, name='chat'),
]
