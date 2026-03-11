import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/asset.dart';
import '../utils/constants.dart';

class AssetService {
  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    if (!prefs.containsKey('userData')) return null;
    final extractedUserData = json.decode(prefs.getString('userData')!) as Map<String, dynamic>;
    return extractedUserData['token'];
  }

  Future<List<Asset>> getAssets() async {
    final token = await _getToken();
    if (token == null) throw Exception('Validation Error: Not authenticated');

    final response = await http.get(
      Uri.parse('${AppConstants.baseUrl}/assets'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );

    if (response.statusCode == 200) {
      final List<dynamic> data = json.decode(response.body);
      return data.map((json) => Asset.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load assets');
    }
  }

  Future<Asset?> getAssetByQR(String qrCode) async {
    // Ideally the backend has an endpoint for this, but for MVP we filter locally or add an endpoint
    // Let's assume we fetch all and find (Optimization needed for scale)
    // Or better: add a specific search endpoint? For now, list filter on client side for simplicity.
    final assets = await getAssets();
    try {
      return assets.firstWhere((a) => a.qrCode == qrCode || a.serialNumber == qrCode || 'ASSET-${a.id}' == qrCode);
    } catch (e) {
      return null;
    }
  }

  Future<void> updateAssetLocation(int id, double lat, double long, {String? location}) async {
    final token = await _getToken();
    if (token == null) throw Exception('Validation Error: Not authenticated');

    final response = await http.put(
      Uri.parse('${AppConstants.baseUrl}/assets/$id'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
      body: json.encode({
        'latitude': lat,
        'longitude': long,
        if (location != null) 'location': location,
      }),
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to update asset location: ${response.body}');
    }
  }

  Future<void> updateAssetTags(int id, {String? qrCode, String? rfidTag, String? bleTag}) async {
    final token = await _getToken();
    if (token == null) throw Exception('Validation Error: Not authenticated');

    final Map<String, dynamic> body = {};
    if (qrCode != null) body['qr_code'] = qrCode;
    if (rfidTag != null) body['rfid_tag'] = rfidTag;
    if (bleTag != null) body['ble_tag'] = bleTag;

    final response = await http.put(
      Uri.parse('${AppConstants.baseUrl}/assets/$id'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
      body: json.encode(body),
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to update asset tags: ${response.body}');
    }
  }
}
