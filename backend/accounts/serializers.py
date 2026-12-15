"""Serializadores de autenticación."""

from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "name",
            "is_staff",
            "is_superuser",
        ]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(style={"input_type": "password"}, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password")

        # El acceso es por correo: se localiza al usuario y se autentica por su username.
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            raise serializers.ValidationError(
                "Correo o contraseña incorrectos.", code="authorization"
            )

        user = authenticate(
            request=self.context.get("request"), username=user.username, password=password
        )
        if user is None:
            raise serializers.ValidationError(
                "Correo o contraseña incorrectos.", code="authorization"
            )
        if not user.is_active:
            raise serializers.ValidationError(
                "Esta cuenta está desactivada.", code="authorization"
            )

        attrs["user"] = user
        return attrs
