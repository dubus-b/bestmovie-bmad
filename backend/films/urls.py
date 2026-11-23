from django.urls import path

from . import views

urlpatterns = [
    path("import/csv", views.ImportCsvView.as_view()),
    path("import/url", views.ImportUrlView.as_view()),
]
