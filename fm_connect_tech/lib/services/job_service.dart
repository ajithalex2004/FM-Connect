import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class JobService with ChangeNotifier {
  final AuthService? auth;
  List<dynamic> _jobs = [];

  JobService(this.auth, this._jobs);

  List<dynamic> get jobs => [..._jobs];

  List<dynamic> get activeJobs {
    return _jobs.where((job) => !['Completed', 'Closed', 'Rejected'].contains(job['status'])).toList();
  }

  List<dynamic> get historyJobs {
    return _jobs.where((job) => ['Completed', 'Closed'].contains(job['status'])).toList();
  }

  Future<void> fetchJobs() async {
    final url = Uri.parse('${AppConstants.baseUrl}/requests');
    try {
      final response = await http.get(
        url,
        headers: {'Authorization': 'Bearer ${auth?.token}'},
      );
      if (response.statusCode == 200) {
        final List<dynamic> loadedJobs = json.decode(response.body);
        _jobs = loadedJobs;
        notifyListeners();
      } else {
         // Handle error
         print("Failed to fetch jobs: ${response.statusCode}");
      }
    } catch (e) {
      print("Error fetching jobs: $e");
      rethrow;
    }
  }

  Future<void> updateStatus(int id, String status) async {
    final url = Uri.parse('${AppConstants.baseUrl}/requests/$id/status');
    try {
        await http.put(
            url,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ${auth?.token}'
            },
            body: json.encode({'status': status})
        );
        final index = _jobs.indexWhere((job) => job['id'] == id);
        if (index >= 0) {
            _jobs[index]['status'] = status;
            notifyListeners();
        }
    } catch (e) {
        rethrow;
    }
  }

  Future<void> assignVehicle(int jobId, String vehicleId, String driverType, String driverName) async {
     // Mock Implementation or Real API if backend ready
     final url = Uri.parse('${AppConstants.baseUrl}/requests/$jobId/vehicle'); // Assuming this endpoint exists/matches Backend
     // We implemented backend handler for this in step 17
     try {
       await http.post(
         url,
         headers: {
           'Content-Type': 'application/json',
            'Authorization': 'Bearer ${auth?.token}'
         },
         body: json.encode({
           'vehicle_id': vehicleId, // Backend expects string per our restoration
           'driver_type': driverType,
           'driver_name': driverName
         })
       );
       // Optimistically update local state if needed
     } catch (e) {
       rethrow;
     }
  }
}
