"""Validaciones de archivos subidos al catálogo (imágenes de productos y variantes)."""

import os

from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

#: Extensiones y tamaño máximos permitidos para las imágenes subidas.
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB


def validate_image_upload(file):
    """Comprueba extensión, tamaño y que el contenido sea una imagen real.

    Evita subir archivos con extensión de imagen pero contenido arbitrario
    (por ejemplo scripts), limitando el daño de archivos maliciosos.
    """
    if not file:
        return

    size = getattr(file, "size", 0) or 0
    if size > MAX_IMAGE_SIZE:
        raise ValidationError("La imagen no puede superar los 5 MB.")

    name = getattr(file, "name", "") or ""
    extension = os.path.splitext(name)[1].lower()
    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_IMAGE_EXTENSIONS))
        raise ValidationError(f"Formato no permitido. Usa uno de: {allowed}.")

    try:
        image = Image.open(file)
        image.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        raise ValidationError("El archivo no es una imagen válida.")
    finally:
        # Deja el archivo listo para volver a leerse al guardarlo.
        if hasattr(file, "seek"):
            file.seek(0)
