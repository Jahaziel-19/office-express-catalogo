"""Pruebas de autenticación por correo con Token de DRF."""

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

User = get_user_model()

# Contraseña solo para la base de datos de pruebas aislada de Django.
TEST_PASSWORD = "test-password-for-tests"


class AuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="admin", email="admin@officeexpress.mx", password=TEST_PASSWORD
        )

    def test_login_por_correo_devuelve_token(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "admin@officeexpress.mx", "password": TEST_PASSWORD},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("token", response.data)
        self.assertEqual(response.data["user"]["email"], "admin@officeexpress.mx")

    def test_login_con_contrasena_incorrecta_falla(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "admin@officeexpress.mx", "password": "mala"},
        )
        self.assertEqual(response.status_code, 400)

    def test_me_requiere_token(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

        login = self.client.post(
            "/api/auth/login/",
            {"email": "admin@officeexpress.mx", "password": TEST_PASSWORD},
        )
        token = login.data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "admin@officeexpress.mx")

    def test_logout_invalida_el_token(self):
        login = self.client.post(
            "/api/auth/login/",
            {"email": "admin@officeexpress.mx", "password": TEST_PASSWORD},
        )
        token = login.data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")

        self.assertEqual(self.client.post("/api/auth/logout/").status_code, 204)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
