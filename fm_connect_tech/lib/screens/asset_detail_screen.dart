import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';
import '../models/asset.dart';
import '../services/asset_service.dart';
import 'asset_scanner_screen.dart'; // Ensure this is exported or create a simple result scanner

class AssetDetailScreen extends StatefulWidget {
  final Asset asset;
  const AssetDetailScreen({super.key, required this.asset});

  @override
  State<AssetDetailScreen> createState() => _AssetDetailScreenState();
}

class _AssetDetailScreenState extends State<AssetDetailScreen> {
  String _geoStatus = "Unknown";
  bool _verifying = false;
  Asset? _localAsset;

  Asset get _asset => _localAsset ?? widget.asset;

  Future<void> _verifyLocation() async {
    setState(() {
      _verifying = true;
      _geoStatus = "Checking Location...";
    });

    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() => _geoStatus = "Location services disabled.");
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          setState(() => _geoStatus = "Permission denied.");
          return;
        }
      }

      Position position = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
      
      double distanceInMeters = Geolocator.distanceBetween(
        position.latitude,
        position.longitude,
        _asset.latitude,
        _asset.longitude,
      );

      if (distanceInMeters <= _asset.geofenceRadius) {
        setState(() => _geoStatus = "Verified! You are ${distanceInMeters.toStringAsFixed(1)}m away.");
      } else {
        setState(() => _geoStatus = "Warning: Out of range (${distanceInMeters.toStringAsFixed(1)}m away).");
      }
    } catch (e) {
      setState(() => _geoStatus = "Error: $e");
    } finally {
      setState(() => _verifying = false);
    }
  }

  Future<void> _geotagAsset() async {
    setState(() => _geoStatus = "Getting location...");
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() => _geoStatus = "Location services disabled.");
        return;
      }
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) return;
      }

      Position position = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
      
      String? address;
      try {
        List<Placemark> placemarks = await placemarkFromCoordinates(position.latitude, position.longitude);
        if (placemarks.isNotEmpty) {
          Placemark place = placemarks[0];
          address = "${place.street}, ${place.subLocality}, ${place.locality}";
          // Clean up address (remove nulls or empty strings if any)
          address = address!.replaceAll(RegExp(r'^, | ,'), '').trim();
        }
      } catch (e) {
        // Geocoding failed, try OSM fallback for Web
        debugPrint("Native geocoding failed: $e, trying OSM...");
        address = await _getAddressFromOSM(position.latitude, position.longitude);
      }

      await AssetService().updateAssetLocation(_asset.id, position.latitude, position.longitude, location: address);
      
      setState(() {
        if (address != null) {
          _geoStatus = "Tagged: $address";
        } else {
          _geoStatus = "Coords updated (Addr lookup failed)";
        }
        
        // Update local state to reflect changes instantly
        _localAsset = Asset(
          id: _asset.id,
          name: _asset.name,
          category: _asset.category,
          location: address ?? _asset.location, // Update location string if geocoded
          serialNumber: _asset.serialNumber,
          status: _asset.status,
          purchaseDate: _asset.purchaseDate,
          warrantyExpiry: _asset.warrantyExpiry,
          latitude: position.latitude,
          longitude: position.longitude,
          geofenceRadius: _asset.geofenceRadius,
          qrCode: _asset.qrCode,
          rfidTag: _asset.rfidTag,
          bleTag: _asset.bleTag,
          createdAt: _asset.createdAt,
          updatedAt: DateTime.now(),
        );
      });
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Asset location updated successfully")));
    } catch (e) {
      setState(() => _geoStatus = "Error updating location");
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("Failed to update location: $e")));
    }
  }

  Future<void> _linkSmartTag() async {
    showDialog(
      context: context,
      builder: (context) {
        String tagValue = "";
        String tagType = "QR"; // Default to QR
        
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: const Text("Link Smart Tag"),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    decoration: const InputDecoration(labelText: "Scan or Enter Tag ID", hintText: "QR-123 or RFID-XYZ"),
                    onChanged: (value) => tagValue = value,
                  ),
                  const SizedBox(height: 10),
                  const Text("Tag Type:", style: TextStyle(fontWeight: FontWeight.bold)),
                  Row(
                    children: [
                      Radio<String>(
                        value: "QR",
                        groupValue: tagType,
                        onChanged: (v) => setDialogState(() => tagType = v!),
                      ),
                      const Text("QR Code"),
                      const SizedBox(width: 10),
                      Radio<String>(
                        value: "RFID",
                        groupValue: tagType,
                        onChanged: (v) => setDialogState(() => tagType = v!),
                      ),
                      const Text("RFID Tag"),
                      const SizedBox(width: 10),
                      Radio<String>(
                        value: "BLE",
                        groupValue: tagType,
                        onChanged: (v) => setDialogState(() => tagType = v!),
                      ),
                      const Text("BLE Tag"),
                    ],
                  ),
                  const SizedBox(height: 10),
                  ElevatedButton.icon(
                    icon: const Icon(Icons.qr_code_scanner),
                    label: const Text("Scan (Simulator)"),
                    onPressed: () {
                      Navigator.pop(context); 
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Scanner integration pending. Please enter manually.")));
                    },
                  )
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text("Cancel"),
                ),
                TextButton(
                  onPressed: () async {
                    if (tagValue.isNotEmpty) {
                        try {
                            if (tagType == "QR") {
                                await AssetService().updateAssetTags(_asset.id, qrCode: tagValue);
                            } else if (tagType == "RFID") {
                                await AssetService().updateAssetTags(_asset.id, rfidTag: tagValue);
                            } else {
                                await AssetService().updateAssetTags(_asset.id, bleTag: tagValue);
                            }
                            
                            setState(() {
                               _localAsset = Asset(
                                  id: _asset.id,
                                  name: _asset.name,
                                  category: _asset.category,
                                  location: _asset.location,
                                  serialNumber: _asset.serialNumber,
                                  status: _asset.status,
                                  purchaseDate: _asset.purchaseDate,
                                  warrantyExpiry: _asset.warrantyExpiry,
                                  latitude: _asset.latitude,
                                  longitude: _asset.longitude,
                                  geofenceRadius: _asset.geofenceRadius,
                                  qrCode: tagType == "QR" ? tagValue : _asset.qrCode, // Update only if QR
                                  rfidTag: tagType == "RFID" ? tagValue : _asset.rfidTag, // Update only if RFID
                                  bleTag: tagType == "BLE" ? tagValue : _asset.bleTag, // Update only if BLE
                                  createdAt: _asset.createdAt,
                                  updatedAt: DateTime.now(),
                               );
                            });

                            if (context.mounted) {
                              Navigator.pop(context);
                              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("$tagType linked successfully")));
                            }
                        } catch(e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("Error: $e")));
                            }
                        }
                    }
                  },
                  child: const Text("Save"),
                )
              ],
            );
          }
        );
      }
     );
  }

  Future<String?> _getAddressFromOSM(double lat, double long) async {
    try {
      final url = Uri.parse('https://nominatim.openstreetmap.org/reverse?format=json&lat=$lat&lon=$long&zoom=18&addressdetails=1');
      final response = await http.get(url, headers: {'User-Agent': 'FMConnectTech/1.0'});
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['display_name'];
      }
    } catch (e) {
      debugPrint("OSM Geocoding failed: $e");
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    // Use local state _asset instead of widget.asset
    return Scaffold(
      appBar: AppBar(title: Text(_asset.name)),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              elevation: 4,
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    ListTile(
                      title: const Text("Current Status"),
                      subtitle: Text(_asset.status, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      trailing: Icon(
                        _asset.status == 'Active' ? Icons.check_circle : Icons.warning,
                        color: _asset.status == 'Active' ? Colors.green : Colors.orange,
                        size: 32,
                      ),
                    ),
                    const Divider(),
                    _infoRow("Serial #", _asset.serialNumber),
                    _infoRow("Category", _asset.category),
                    _infoRow("Location", _asset.location),
                    _infoRow("RFID Tag", _asset.rfidTag.isEmpty ? "N/A" : _asset.rfidTag),
                    _infoRow("BLE Tag", _asset.bleTag.isEmpty ? "N/A" : _asset.bleTag),
                    _infoRow("QR Code", _asset.qrCode.isEmpty ? "N/A" : _asset.qrCode), // Added QR Code display
                  ],
                ),
              ),
            ),

            const SizedBox(height: 20),
            const Text("Geo-Fencing Verification", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            Card(
              color: Colors.blue.shade50,
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    if (_asset.latitude != 0 && _asset.longitude != 0) ...[
                      Text("Asset Coords: ${_asset.latitude}, ${_asset.longitude}"),
                      Text("Geofence Radius: ${_asset.geofenceRadius}m"),
                      const SizedBox(height: 10),
                      Text(_geoStatus, style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: _geoStatus.startsWith("Verified") ? Colors.green : Colors.red,
                      )),
                      const SizedBox(height: 10),
                      ElevatedButton.icon(
                        onPressed: _verifyLocation,
                        icon: const Icon(Icons.my_location),
                        label: Text(_verifying ? "Verifying..." : "Verify My Presence"),
                      ),
                    ] else
                      const Padding(
                        padding: EdgeInsets.only(bottom: 10),
                        child: Text("No GPS coordinates configured for this asset."),
                      ),
                    const SizedBox(height: 20),
                    const Divider(),
                    const Padding(padding: EdgeInsets.only(bottom: 10), child: Text("Asset Actions", style: TextStyle(fontWeight: FontWeight.bold))),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        ElevatedButton.icon(
                          onPressed: _geotagAsset,
                          icon: const Icon(Icons.add_location_alt),
                          label: const Text("Geotag Asset"),
                          style: ElevatedButton.styleFrom(backgroundColor: Colors.orange),
                        ),
                        ElevatedButton.icon(
                          onPressed: _linkSmartTag,
                          icon: const Icon(Icons.nfc),
                          label: const Text("Link Tag"),
                          style: ElevatedButton.styleFrom(backgroundColor: Colors.purple),
                        ),
                      ],
                    )
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Label takes up fixed width or shrinks
          Text(label, style: const TextStyle(fontWeight: FontWeight.w500, color: Colors.grey)),
          const SizedBox(width: 16),
          // Value takes remaining space
          Flexible(
            child: Text(
              value, 
              style: const TextStyle(fontWeight: FontWeight.w500),
              textAlign: TextAlign.end,
              maxLines: 3, // Increased to 3 just in case
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
