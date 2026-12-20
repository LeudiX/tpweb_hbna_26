from rest_framework import serializers
from .models import Departamento, CentroDesarrollo, MiembroConsejo, MiembroFEU

class DepartamentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Departamento
        fields = '__all__'

class CentroSerializer(serializers.ModelSerializer):
    class Meta:
        model = CentroDesarrollo
        fields = '__all__'

class ConsejoSerializer(serializers.ModelSerializer):
    class Meta:
        model = MiembroConsejo
        fields = '__all__'

class FEUSerializer(serializers.ModelSerializer):
    class Meta:
        model = MiembroFEU
        fields = '__all__'

    def validate_edad(self, value):
        if value is None:
            return value
        if value < 0:
            raise serializers.ValidationError("La edad no puede ser negativa.")
        if value > 30:
            raise serializers.ValidationError("La edad no puede ser mayor a 30.")
        return value

    def validate_ano_escolar(self, value):
        if value is None:
            return value
        if value != 4:
            raise serializers.ValidationError("El año escolar debe ser 4.")
        return value