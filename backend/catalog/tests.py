"""Pruebas del catálogo: reglas de negocio, borrado lógico y endpoints públicos."""

import tempfile
from datetime import timedelta
from decimal import Decimal
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from .models import Category, Product, ProductVariant

User = get_user_model()

# Contraseña solo para la base de datos de pruebas aislada de Django.
TEST_PASSWORD = "test-password-for-tests"


def make_image(name: str = "imagen.jpg") -> SimpleUploadedFile:
    """Genera una imagen JPEG mínima en memoria para los campos ImageField."""
    buffer = BytesIO()
    Image.new("RGB", (16, 16), "white").save(buffer, format="JPEG")
    buffer.seek(0)
    return SimpleUploadedFile(name, buffer.read(), content_type="image/jpeg")


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class CatalogTestCase(TestCase):
    """Base con datos mínimos comunes."""

    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Papelería")
        self.product = Product.objects.create(
            name="Cuaderno A5",
            description="80 hojas",
            image=make_image(),
            category=self.category,
            is_published=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            code="A5-80",
            name="Cuaderno 80 hojas",
            price=Decimal("95.00"),
            is_active=True,
        )


class PublicVisibilityTests(CatalogTestCase):
    """La visibilidad pública exige publicado + categoría vigente + variante activa."""

    def public_ids(self):
        response = self.client.get("/api/public/products/")
        self.assertEqual(response.status_code, 200)
        return [item["id"] for item in response.data["results"]]

    def test_producto_visible_aparece(self):
        self.assertIn(self.product.id, self.public_ids())

    def test_producto_eliminado_se_oculta(self):
        self.product.is_deleted = True
        self.product.save()
        self.assertNotIn(self.product.id, self.public_ids())

    def test_producto_no_publicado_se_oculta(self):
        self.product.is_published = False
        self.product.save()
        self.assertNotIn(self.product.id, self.public_ids())

    def test_categoria_eliminada_oculta_sus_productos(self):
        self.category.is_deleted = True
        self.category.save()
        self.assertNotIn(self.product.id, self.public_ids())

    def test_producto_sin_variante_activa_se_oculta(self):
        self.variant.is_active = False
        self.variant.save()
        self.assertNotIn(self.product.id, self.public_ids())

    def test_detalle_publico_expone_solo_variantes_activas(self):
        ProductVariant.objects.create(
            product=self.product,
            code="A5-100",
            name="Cuaderno 100 hojas",
            price=Decimal("120.00"),
            is_active=False,
        )
        response = self.client.get(f"/api/public/products/{self.product.id}/")
        self.assertEqual(response.status_code, 200)
        codigos = [variant["code"] for variant in response.data["variants"]]
        self.assertEqual(codigos, ["A5-80"])

    def test_detalle_publico_de_producto_no_visible_da_404(self):
        self.product.is_published = False
        self.product.save()
        response = self.client.get(f"/api/public/products/{self.product.id}/")
        self.assertEqual(response.status_code, 404)

    def test_busqueda_publica_por_codigo_de_variante(self):
        response = self.client.get("/api/public/products/", {"search": "A5-80"})
        self.assertIn(self.product.id, [item["id"] for item in response.data["results"]])


class ProductWriteRulesTests(CatalogTestCase):
    """Reglas de escritura del panel administrativo."""

    def setUp(self):
        super().setUp()
        self.admin = User.objects.create_user(
            username="admin", email="admin@officeexpress.mx", password=TEST_PASSWORD
        )
        self.client.force_authenticate(self.admin)

    def test_no_se_puede_asignar_categoria_eliminada(self):
        deleted = Category.objects.create(name="Sin uso")
        deleted.is_deleted = True
        deleted.save()
        response = self.client.post(
            "/api/products/",
            {
                "name": "Producto nuevo",
                "image": make_image("nuevo.jpg"),
                "category": deleted.id,
                "is_published": False,
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("category", response.data)

    def test_no_se_puede_publicar_sin_variante_activa(self):
        response = self.client.post(
            "/api/products/",
            {
                "name": "Producto sin presentaciones",
                "image": make_image("sin-presentaciones.jpg"),
                "category": self.category.id,
                "is_published": True,
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("is_published", response.data)

    def test_se_puede_publicar_al_agregar_variante_activa(self):
        product = Product.objects.create(
            name="Engargolado",
            image=make_image("eng.jpg"),
            category=self.category,
            is_published=False,
        )
        ProductVariant.objects.create(
            product=product, code="ENG-1", name="Hasta 150 hojas", price=Decimal("45.00")
        )
        response = self.client.patch(
            f"/api/products/{product.id}/", {"is_published": True}, format="multipart"
        )
        self.assertEqual(response.status_code, 200)
        product.refresh_from_db()
        self.assertTrue(product.is_published)

    def test_codigo_de_variante_duplicado_se_rechaza(self):
        response = self.client.post(
            f"/api/products/{self.product.id}/variants/",
            {"code": "A5-80", "name": "Otra", "price": "10.00"},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("code", response.data)

    def test_precio_de_variante_debe_ser_positivo(self):
        response = self.client.post(
            f"/api/products/{self.product.id}/variants/",
            {"code": "NUEVO-1", "name": "Gratis", "price": "0"},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("price", response.data)

    def test_imagen_de_variante_usa_la_del_producto_como_respaldo(self):
        response = self.client.get(f"/api/products/{self.product.id}/")
        self.assertEqual(response.status_code, 200)
        variant = response.data["variants"][0]
        self.assertIsNotNone(variant["image_url"])


class UploadSanitizationTests(CatalogTestCase):
    """La subida de imágenes valida extensión, tamaño y contenido real."""

    def setUp(self):
        super().setUp()
        self.admin = User.objects.create_user(
            username="staff", email="staff@officeexpress.mx", password=TEST_PASSWORD
        )
        self.client.force_authenticate(self.admin)

    def test_rechaza_extension_no_permitida(self):
        bad = SimpleUploadedFile("notas.txt", b"contenido", content_type="text/plain")
        response = self.client.post(
            "/api/products/",
            {"name": "Producto", "image": bad, "category": self.category.id},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("image", response.data)

    def test_rechaza_archivo_que_no_es_imagen(self):
        bad = SimpleUploadedFile("falsa.png", b"no soy una imagen", content_type="image/png")
        response = self.client.post(
            "/api/products/",
            {"name": "Producto", "image": bad, "category": self.category.id},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("image", response.data)


class CategoryRulesTests(CatalogTestCase):
    """Reglas de las categorías."""

    def setUp(self):
        super().setUp()
        self.admin = User.objects.create_user(
            username="admin", email="admin@officeexpress.mx", password=TEST_PASSWORD
        )
        self.client.force_authenticate(self.admin)

    def test_nombre_duplicado_sin_distinguir_mayusculas(self):
        response = self.client.post("/api/categories/", {"name": "PAPELERÍA"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("name", response.data)

    def test_endpoint_requiere_autenticacion(self):
        self.client.force_authenticate(None)
        response = self.client.get("/api/categories/")
        self.assertEqual(response.status_code, 401)


class SoftDeleteTests(CatalogTestCase):
    """Eliminaciones del panel: borrado lógico con bloqueo por conflictos."""

    def setUp(self):
        super().setUp()
        self.admin = User.objects.create_user(
            username="admin", email="admin@officeexpress.mx", password=TEST_PASSWORD
        )
        self.client.force_authenticate(self.admin)

    def test_no_se_puede_eliminar_producto_con_variantes(self):
        response = self.client.delete(f"/api/products/{self.product.id}/")
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.data["conflicts"]["variants"], 1)

    def test_eliminar_producto_sin_variantes_lo_oculta(self):
        product = Product.objects.create(
            name="Suelto", image=make_image("suelto.jpg"), category=self.category
        )
        response = self.client.delete(f"/api/products/{product.id}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Product.objects.filter(pk=product.id).exists())
        self.assertTrue(Product.all_objects.filter(pk=product.id, is_deleted=True).exists())

    def test_no_se_puede_eliminar_categoria_con_productos(self):
        response = self.client.delete(f"/api/categories/{self.category.id}/")
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.data["conflicts"]["products"], 1)

    def test_eliminar_categoria_vacia(self):
        empty = Category.objects.create(name="Vacía")
        response = self.client.delete(f"/api/categories/{empty.id}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Category.objects.filter(pk=empty.id).exists())
        self.assertTrue(Category.all_objects.filter(pk=empty.id, is_deleted=True).exists())

    def test_borrado_masivo_reporta_bloqueados(self):
        libre = Product.objects.create(
            name="Libre", image=make_image("libre.jpg"), category=self.category
        )
        response = self.client.post(
            "/api/products/bulk-delete/",
            {"ids": [libre.id, self.product.id]},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["deleted"], [libre.id])
        self.assertEqual([item["id"] for item in response.data["blocked"]], [self.product.id])

    def test_indicadores_excluyen_eliminados(self):
        libre = Product.objects.create(
            name="Libre", image=make_image("libre.jpg"), category=self.category
        )
        libre.is_deleted = True
        libre.save()
        response = self.client.get("/api/products/")
        ids = [item["id"] for item in response.data["results"]]
        self.assertNotIn(libre.id, ids)


class PurgeCommandTests(CatalogTestCase):
    """El comando de purga respeta el periodo de retención."""

    def _deleted_product(self, name: str, days: int) -> Product:
        product = Product.objects.create(
            name=name, image=make_image(f"{name}.jpg"), category=self.category
        )
        product.is_deleted = True
        product.deleted_at = timezone.now() - timedelta(days=days)
        product.save()
        return product

    def test_purga_elimina_fuera_de_retencion(self):
        product = self._deleted_product("viejo", 40)
        call_command("purge_deleted")
        self.assertFalse(Product.all_objects.filter(pk=product.id).exists())

    def test_purga_respeta_retencion(self):
        product = self._deleted_product("reciente", 1)
        call_command("purge_deleted")
        self.assertTrue(Product.all_objects.filter(pk=product.id).exists())
