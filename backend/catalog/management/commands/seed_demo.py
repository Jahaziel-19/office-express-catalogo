"""Comando de datos de demostración para Office Express."""

import os
from decimal import Decimal
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.utils.text import slugify
from PIL import Image, ImageDraw, ImageFont

from catalog.models import Category, Product, ProductVariant

User = get_user_model()

# Correo del administrador de demostración (sobreescribible con SEED_ADMIN_EMAIL).
# La contraseña NO tiene valor por defecto: se exige SEED_ADMIN_PASSWORD.
ADMIN_EMAIL = os.getenv("SEED_ADMIN_EMAIL", "admin@officeexpress.mx")

CATEGORIES = [
    ("Copiado e impresión", "Copias, impresiones y servicios de reprografía."),
    ("Papelería", "Cuadernos, papel, carpetas y artículos de escritorio."),
    ("Encuadernación", "Engargolado, plastificado y acabados."),
    ("Material escolar", "Plumas, marcadores, reglas y útiles escolares."),
]

PRODUCTS = [
    {
        "name": "Copia B/N",
        "description": "Carta / Blanco y negro",
        "category": "Copiado e impresión",
        "variants": [
            ("COPIA-BN-CARTA", "Carta, por cara", "1.50"),
            ("COPIA-BN-OFICIO", "Oficio, por cara", "2.00"),
            ("COPIA-BN-DOBLE", "Doble carta, por cara", "3.00"),
        ],
    },
    {
        "name": "Impresión color láser",
        "description": "Carta / Couché 150 g",
        "category": "Copiado e impresión",
        "variants": [
            ("IMP-COLOR-CARTA", "Carta, por cara", "8.00"),
            ("IMP-COLOR-OFICIO", "Oficio, por cara", "10.00"),
        ],
    },
    {
        "name": "Engargolado",
        "description": "Anillo metálico o plástico",
        "category": "Encuadernación",
        "variants": [
            ("ENG-METALICO-150", "Metálico hasta 150 h.", "45.00"),
            ("ENG-PLASTICO-250", "Plástico hasta 250 h.", "60.00"),
        ],
    },
    {
        "name": "Plastificado carta",
        "description": "Mica térmica 5 mil",
        "category": "Encuadernación",
        "variants": [
            ("PLAS-CARTA", "Carta, por pieza", "25.00"),
            ("PLAS-OFICIO", "Oficio, por pieza", "35.00"),
        ],
    },
    {
        "name": "Resma papel bond 75 g",
        "description": "Paquete 500 hojas",
        "category": "Papelería",
        "variants": [
            ("RESMA-CARTA", "Carta", "120.00"),
            ("RESMA-OFICIO", "Oficio", "150.00"),
        ],
    },
    {
        "name": "Cuaderno A5",
        "description": "80 hojas / Puntos",
        "category": "Papelería",
        "variants": [
            ("CUAD-A5-PUNTOS", "Pasta blanda, puntos", "95.00"),
            ("CUAD-A5-RAYA", "Pasta dura, raya", "135.00"),
        ],
    },
    {
        "name": "Set de bolígrafos gel 0.5 mm",
        "description": "Caja 6 piezas / Negro",
        "category": "Material escolar",
        "variants": [
            ("BOL-GEL-NEGRO", "Tinta gel negro", "85.00"),
            ("BOL-GEL-COLORES", "Surtidos", "95.00"),
        ],
    },
    {
        "name": "Carpeta archivadora kraft",
        "description": "Tamaño carta / Lomo 5 cm",
        "category": "Papelería",
        "variants": [
            ("CARP-KRAFT-2A", "2 argollas", "65.00"),
            ("CARP-KRAFT-3A", "3 argollas", "78.00"),
        ],
    },
    {
        "name": "Marcadores pastel x6",
        "description": "Punta biselada",
        "category": "Material escolar",
        "variants": [
            ("MARC-PASTEL-6", "Set 6 colores", "78.00"),
        ],
    },
    {
        "name": "Notas adhesivas",
        "description": "Cubo 400 hojas / 76×76 mm",
        "category": "Papelería",
        "variants": [
            ("NOTAS-400-4T", "4 tonos", "42.00"),
        ],
    },
]

# Color por categoría para las imágenes de ejemplo.
CATEGORY_COLORS = {
    "Copiado e impresión": (29, 59, 196),
    "Papelería": (238, 241, 251),
    "Encuadernación": (255, 198, 26),
    "Material escolar": (27, 127, 79),
}


def placeholder_image(text: str, color: tuple[int, int, int]) -> ContentFile:
    """Genera una imagen JPEG de ejemplo con el nombre del producto."""
    image = Image.new("RGB", (800, 600), color)
    draw = ImageDraw.Draw(image)

    # Texto legible sobre fondos claros u oscuros.
    luminance = 0.299 * color[0] + 0.587 * color[1] + 0.114 * color[2]
    text_color = (14, 24, 56) if luminance > 140 else (255, 255, 255)

    font = ImageFont.load_default(size=52)
    bbox = draw.textbbox((0, 0), text, font=font)
    x = (800 - (bbox[2] - bbox[0])) / 2
    y = (600 - (bbox[3] - bbox[1])) / 2
    draw.text((x, y), text, fill=text_color, font=font)

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=85)
    return ContentFile(buffer.getvalue(), name=f"{slugify(text)[:40] or 'producto'}.jpg")


class Command(BaseCommand):
    help = "Carga categorías, productos y variantes de demostración, y el usuario administrador."

    def handle(self, *args, **options):
        self._create_admin()
        categories = self._create_categories()
        self._create_products(categories)
        self.stdout.write(self.style.SUCCESS("Datos de demostración cargados correctamente."))

    def _create_admin(self):
        if User.objects.filter(email__iexact=ADMIN_EMAIL).exists():
            self.stdout.write(f"El usuario administrador {ADMIN_EMAIL} ya existe.")
            return
        password = os.getenv("SEED_ADMIN_PASSWORD", "")
        if not password:
            raise CommandError(
                "Define SEED_ADMIN_PASSWORD en el entorno para crear el usuario "
                "administrador de demostración (no hay contraseña por defecto)."
            )
        User.objects.create_superuser(
            username=ADMIN_EMAIL, email=ADMIN_EMAIL, password=password
        )
        self.stdout.write(self.style.SUCCESS(f"Usuario administrador creado: {ADMIN_EMAIL}"))

    def _create_categories(self):
        categories = {}
        for name, description in CATEGORIES:
            category, _ = Category.objects.get_or_create(
                name=name, defaults={"description": description}
            )
            categories[name] = category
        return categories

    def _create_products(self, categories):
        for data in PRODUCTS:
            category = categories[data["category"]]
            product, created = Product.objects.get_or_create(
                name=data["name"],
                defaults={
                    "description": data["description"],
                    "category": category,
                    "is_published": True,
                },
            )
            if created:
                color = CATEGORY_COLORS.get(data["category"], (238, 241, 251))
                product.image.save(
                    f"{slugify(data['name'])[:40]}.jpg",
                    placeholder_image(data["name"], color),
                    save=True,
                )

            for code, name, price in data["variants"]:
                ProductVariant.objects.get_or_create(
                    code=code,
                    defaults={
                        "product": product,
                        "name": name,
                        "price": Decimal(price),
                        "is_active": True,
                    },
                )
