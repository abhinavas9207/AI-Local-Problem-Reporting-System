from django.db import models
from django.contrib.auth.hashers import make_password, check_password as django_check_password


class User(models.Model):
    ROLE_CHOICES = [
        ('citizen', 'Citizen'),
        ('admin', 'Admin'),
    ]
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15, blank=True)
    area = models.CharField(max_length=200)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='citizen')
    password = models.CharField(max_length=256)

    created_at = models.DateTimeField(auto_now_add=True)

    def set_password(self, raw_password):
        self.password = make_password(raw_password)

    def check_password(self, raw_password):
        return django_check_password(raw_password, self.password)

    def __str__(self):
        return f"{self.name} <{self.email}>"


class Complaint(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Resolved', 'Resolved'),
        ('Rejected', 'Rejected'),
    ]
    PRIORITY_CHOICES = [
        ('Low', 'Low'), ('Medium', 'Medium'), ('High',
                                               'High'), ('Critical', 'Critical'),
    ]
    CATEGORY_CHOICES = [
        ('Garbage', 'Garbage'),
        ('Damaged Roads', 'Damaged Roads'),
        ('Streetlights', 'Streetlights'),
        ('Water Leakage', 'Water Leakage'),
        ('Drainage', 'Drainage'),
        ('Electricity', 'Electricity'),
        ('Other', 'Other'),
    ]
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='complaints')
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(
        max_length=50, choices=CATEGORY_CHOICES, default='Other')
    ai_category = models.CharField(max_length=50, blank=True)
    priority = models.CharField(
        max_length=20, choices=PRIORITY_CHOICES, default='Medium')
    ai_priority = models.CharField(max_length=20, blank=True)
    ai_confidence = models.FloatField(default=0.0)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='Pending')
    location = models.CharField(max_length=300)
    image = models.FileField(upload_to='complaints/', null=True, blank=True)
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.status})"
