"""Vistas de nivel de proyecto."""

from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    """Comprobación de estado del servicio y de la conexión a la base de datos."""
    database_ok = True
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:  # pragma: no cover - solo informativo
        database_ok = False

    return Response(
        {"status": "ok" if database_ok else "degraded", "database": database_ok}
    )
