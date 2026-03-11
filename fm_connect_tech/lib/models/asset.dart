class Asset {
  final int id;
  final String name;
  final String category;
  final String location;
  final String serialNumber;
  final String status;
  final String qrCode;
  final String rfidTag;
  final String bleTag;
  final double latitude;
  final double longitude;
  final int geofenceRadius;
  final DateTime? purchaseDate;
  final DateTime? warrantyExpiry;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  Asset({
    required this.id,
    required this.name,
    required this.category,
    required this.location,
    required this.serialNumber,
    required this.status,
    required this.qrCode,
    required this.rfidTag,
    required this.bleTag,
    required this.latitude,
    required this.longitude,
    required this.geofenceRadius,
    this.purchaseDate,
    this.warrantyExpiry,
    this.createdAt,
    this.updatedAt,
  });

  factory Asset.fromJson(Map<String, dynamic> json) {
    return Asset(
      id: json['id'],
      name: json['name'] ?? '',
      category: json['category'] ?? '',
      location: json['location'] ?? '',
      serialNumber: json['serial_number'] ?? '',
      status: json['status'] ?? '',
      qrCode: json['qr_code'] ?? '',
      rfidTag: json['rfid_tag'] ?? '',
      bleTag: json['ble_tag'] ?? '',
      latitude: (json['latitude'] ?? 0).toDouble(),
      longitude: (json['longitude'] ?? 0).toDouble(),
      geofenceRadius: json['geofence_radius'] ?? 50,
      purchaseDate: json['purchase_date'] != null ? DateTime.parse(json['purchase_date']) : null,
      warrantyExpiry: json['warranty_expiry'] != null ? DateTime.parse(json['warranty_expiry']) : null,
      createdAt: json['created_at'] != null ? DateTime.parse(json['created_at']) : null,
      updatedAt: json['updated_at'] != null ? DateTime.parse(json['updated_at']) : null,
    );
  }
}
