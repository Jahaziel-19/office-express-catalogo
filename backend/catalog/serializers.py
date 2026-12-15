"""Serializadores del catálogo para el panel administrativo y el catálogo público."""

from rest_framework import serializers

from .models import Category, Product, ProductVariant
from .validators import validate_image_upload


def absolute_url(request, file_field):
    """Devuelve la URL absoluta de un archivo, o None si no existe."""
    if not file_field:
        return None
    url = file_field.url
    return request.build_absolute_uri(url) if request else url


# ===== Administración =====


class CategorySerializer(serializers.ModelSerializer):
    products_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "description",
            "products_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_products_count(self, obj):
        """Productos vigentes (sin contar los eliminados)."""
        return Product.objects.filter(category=obj).count()

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("El nombre es obligatorio.")
        duplicates = Category.all_objects.filter(name__iexact=value)
        if self.instance:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError("Ya existe una categoría con ese nombre.")
        return value


class VariantSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "product",
            "code",
            "name",
            "price",
            "image",
            "image_url",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["product", "created_at", "updated_at"]
        extra_kwargs = {
            "image": {
                "write_only": True,
                "required": False,
                "allow_null": True,
                "validators": [validate_image_upload],
            }
        }

    def get_image_url(self, obj):
        """Usa la imagen de la variante o, si no tiene, la del producto (regla de imágenes)."""
        request = self.context.get("request")
        image = obj.image or (obj.product.image if obj.product_id else None)
        return absolute_url(request, image)

    def validate_code(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("El código es obligatorio.")
        duplicates = ProductVariant.objects.filter(code__iexact=value)
        if self.instance:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError("Ya existe una variante con ese código.")
        return value

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("El precio debe ser mayor que cero.")
        return value


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    image_url = serializers.SerializerMethodField()
    min_price = serializers.SerializerMethodField()
    variants_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "description",
            "image_url",
            "category",
            "category_name",
            "is_published",
            "min_price",
            "variants_count",
            "created_at",
            "updated_at",
        ]

    def get_image_url(self, obj):
        return absolute_url(self.context.get("request"), obj.image)

    def get_min_price(self, obj):
        prices = [v.price for v in obj.variants.all() if v.is_active]
        return min(prices) if prices else None

    def get_variants_count(self, obj):
        return len(obj.variants.all())


class ProductDetailSerializer(ProductListSerializer):
    variants = VariantSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ["variants"]


class ProductWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "description",
            "image",
            "category",
            "is_published",
        ]
        extra_kwargs = {"image": {"validators": [validate_image_upload]}}

    def validate(self, attrs):
        """Regla: para publicar un producto se requiere al menos una variante activa."""
        instance = self.instance
        is_published = attrs.get("is_published", getattr(instance, "is_published", False))
        if is_published:
            has_active_variant = bool(
                instance and instance.variants.filter(is_active=True).exists()
            )
            if not has_active_variant:
                raise serializers.ValidationError(
                    {
                        "is_published": "El producto necesita al menos una variante activa "
                        "antes de publicarse."
                    }
                )
        return attrs


# ===== Catálogo público =====


class PublicCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description"]


class PublicVariantSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ["id", "code", "name", "price", "image_url"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        image = obj.image or (obj.product.image if obj.product_id else None)
        return absolute_url(request, image)


class PublicProductListSerializer(serializers.ModelSerializer):
    category = serializers.IntegerField(source="category_id", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    image_url = serializers.SerializerMethodField()
    min_price = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "description",
            "image_url",
            "category",
            "category_name",
            "min_price",
        ]

    def get_image_url(self, obj):
        return absolute_url(self.context.get("request"), obj.image)

    def get_min_price(self, obj):
        prices = [v.price for v in obj.variants.all() if v.is_active]
        return min(prices) if prices else None


class PublicProductDetailSerializer(PublicProductListSerializer):
    variants = serializers.SerializerMethodField()

    class Meta(PublicProductListSerializer.Meta):
        fields = PublicProductListSerializer.Meta.fields + ["variants"]

    def get_variants(self, obj):
        active = [v for v in obj.variants.all() if v.is_active]
        return PublicVariantSerializer(active, many=True, context=self.context).data
