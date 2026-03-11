import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:fm_connect_tech/utils/constants.dart';
import 'package:fm_connect_tech/services/auth_service.dart';

class InventoryService {
  final AuthService _authService = AuthService();

  // Helper to get headers with token
  Future<Map<String, String>> _getHeaders() async {
    final token = await _authService.getToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  // Fetch On-Hand Inventory
  Future<List<dynamic>> getOnHandInventory(int techId) async {
    final headers = await _getHeaders();
    final url = Uri.parse('${AppConstants.baseUrl}/technicians/$techId/inventory');
    
    final response = await http.get(url, headers: headers);

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load inventory');
    }
  }

  // Fetch Pending Assignments
  Future<List<dynamic>> getPendingAssignments(int techId) async {
    final headers = await _getHeaders();
    final url = Uri.parse('${AppConstants.baseUrl}/technicians/$techId/inventory/pending');
    
    final response = await http.get(url, headers: headers);

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load pending assignments');
    }
  }

  // Accept Assignment
  Future<void> acceptAssignment(int assignmentId) async {
    final headers = await _getHeaders();
    final url = Uri.parse('${AppConstants.baseUrl}/inventory/assignments/$assignmentId/accept');
    
    final response = await http.post(url, headers: headers);

    if (response.statusCode != 200) {
      throw Exception('Failed to accept assignment');
    }
  }

  // Return Inventory
  Future<void> returnInventory(int inventoryId, int quantity) async {
    final userId = await _authService.getUserId();
    if (userId == null) throw Exception('User not authenticated');

    final headers = await _getHeaders();
    final url = Uri.parse('${AppConstants.baseUrl}/technicians/$userId/inventory/return');
    
    final response = await http.post(
      url,
      headers: headers,
      body: json.encode({
        'inventory_id': inventoryId,
        'quantity': quantity,
      }),
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to return inventory: ${response.body}');
    }
  }

  Future<void> useInventory(int jobId, int inventoryId, int quantity) async {
    final headers = await _getHeaders();
    
    // Using the mock-replaced endpoint
    final url = Uri.parse('${AppConstants.baseUrl}/jobs/$jobId/inventory');

    final response = await http.post(
      url,
      headers: headers,
      body: json.encode({
        'inventory_id': inventoryId,
        'quantity': quantity,
      }),
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to record inventory usage: ${response.body}');
    }
  }

  Future<List<dynamic>> getUsedInventory(int jobId) async {
    final headers = await _getHeaders();
    final url = Uri.parse('${AppConstants.baseUrl}/requests/$jobId/inventory');
    
    final response = await http.get(
      url,
      headers: headers,
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to fetch used inventory');
    }
  }
}
