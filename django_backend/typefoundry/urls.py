from django.urls import path
from studio import views

urlpatterns = [
    path("api/projects", views.projects_collection, name="projects_collection"),
    path("api/projects/<str:project_id>", views.project_detail, name="project_detail"),
    path("api/projects/<str:project_id>/backups", views.project_backups, name="project_backups"),
    path(
        "api/projects/<str:project_id>/backups/<str:filename>/restore",
        views.restore_backup,
        name="restore_backup",
    ),
    path("api/projects/<str:project_id>/export", views.export_font, name="export_font"),
    path("api/import/font", views.import_font, name="import_font"),
    path("api/validate", views.validate_font, name="validate_font"),
]
