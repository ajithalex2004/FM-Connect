import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../utils/constants.dart';

class AuthService with ChangeNotifier {
  String? _token;
  Map<String, dynamic>? _user;

  bool get isAuth => _token != null;
  String? get token => _token;
  Map<String, dynamic>? get user => _user;

  Future<bool> tryAutoLogin() async {
    print('Trying auto login...');
    try {
      final prefs = await SharedPreferences.getInstance().timeout(
        const Duration(seconds: 4),
        onTimeout: () {
          print('SharedPreferences timed out');
          throw TimeoutException('SharedPreferences timed out');
        },
      );
      print('SharedPreferences instance obtained');
      if (!prefs.containsKey('userData')) {
        print('No userData found in prefs');
        return false;
      }

      print('userData found, decoding...');
      final extractedUserData = json.decode(prefs.getString('userData')!) as Map<String, dynamic>;
      _token = extractedUserData['token'];
      _user = extractedUserData['user'];
      print('Auto login successful, notifying listeners');
      notifyListeners();
      return true;
    } catch (error) {
      print('Auto login failed: $error');
      return false;
    }
  }

  Future<void> login(String email, String password) async {
    final url = Uri.parse('${AppConstants.baseUrl}/auth/login');
    try {
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      );

      if (response.statusCode == 200) {
        final responseData = json.decode(response.body);
        _token = responseData['token'];
        _user = responseData['user'];

        final prefs = await SharedPreferences.getInstance();
        final userData = json.encode({
          'token': _token,
          'user': _user,
        });
        prefs.setString('userData', userData);
        notifyListeners();
      } else {
        throw Exception('Failed to login');
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<String?> getToken() async {
    if (_token != null) return _token;
    await tryAutoLogin();
    return _token;
  }

  Future<int?> getUserId() async {
    if (_user != null) return _user!['id'];
    await tryAutoLogin();
    return _user != null ? _user!['id'] : null;
  }

  Future<void> logout() async {
    _token = null;
    _user = null;
    final prefs = await SharedPreferences.getInstance();
    prefs.remove('userData');
    notifyListeners();
  }
}
