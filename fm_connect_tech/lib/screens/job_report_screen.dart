import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:signature/signature.dart';
import 'package:image_picker/image_picker.dart';
import '../services/inventory_service.dart';

class JobReportScreen extends StatefulWidget {
  static const routeName = '/job-report';
  const JobReportScreen({super.key});

  @override
  State<JobReportScreen> createState() => _JobReportScreenState();
}

class _JobReportScreenState extends State<JobReportScreen> {
  final _notesController = TextEditingController();
  final SignatureController _controller = SignatureController(
    penStrokeWidth: 5,
    penColor: Colors.black,
    exportBackgroundColor: Colors.white,
  );
  
  final ImagePicker _picker = ImagePicker();
  List<XFile> _images = [];

  // Inventory Logic
  int? _jobId;
  List<dynamic> _usedParts = [];
  bool _isLoadingInventory = false;
  // ignore: unused_field
  final InventoryService _inventoryService = InventoryService(); 

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final args = ModalRoute.of(context)?.settings.arguments;
    if (args is int) {
      _jobId = args;
      _fetchUsedInventory();
    } else if (args is Map<String, dynamic> && args.containsKey('jobId')) {
       _jobId = args['jobId'];
       _fetchUsedInventory();
    }
  }

  Future<void> _fetchUsedInventory() async {
    if (_jobId == null) return;
    setState(() => _isLoadingInventory = true);
    try {
      final parts = await InventoryService().getUsedInventory(_jobId!);
      if (mounted) setState(() => _usedParts = parts);
    } catch (e) {
      print("Error fetching used parts: $e");
    } finally {
      if (mounted) setState(() => _isLoadingInventory = false);
    }
  }

  Future<void> _pickImage() async {
    try {
      final XFile? image = await _picker.pickImage(source: ImageSource.camera);
      if (image != null) {
        setState(() {
          _images.add(image);
        });
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to pick image: $e')));
    }
  }

  void _removeImage(int index) {
    setState(() {
      _images.removeAt(index);
    });
  }

  @override
  void dispose() {
    _notesController.dispose();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Job Completion Report')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_jobId != null) ...[
              const Text('Parts Consumed:', style: TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(height: 5),
              Container(
                decoration: BoxDecoration(border: Border.all(color: Colors.grey.shade300)),
                height: 100, // Fixed height or shrinkWrap
                child: _isLoadingInventory 
                  ? const Center(child: CircularProgressIndicator()) 
                  : _usedParts.isEmpty 
                    ? const Center(child: Text("No parts recorded."))
                    : ListView.builder(
                        itemCount: _usedParts.length,
                        itemBuilder: (ctx, i) {
                          final part = _usedParts[i];
                          return ListTile(
                            dense: true,
                            title: Text(part['name'] ?? 'Item'),
                            trailing: Text('Qty: ${part['quantity']}'),
                          );
                        },
                      ),
              ),
              const SizedBox(height: 20),
            ],

            const Text('Technician Notes:', style: TextStyle(fontWeight: FontWeight.bold)),
            TextField(
              controller: _notesController,
              maxLines: 4,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Describe work done...',
              ),
            ),
            const SizedBox(height: 20),
            
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Job Photos:', style: TextStyle(fontWeight: FontWeight.bold)),
                TextButton.icon(
                  onPressed: _pickImage,
                  icon: const Icon(Icons.camera_alt),
                  label: const Text('Add Media'),
                ),
              ],
            ),
            if (_images.isNotEmpty)
              Container(
                height: 100,
                margin: const EdgeInsets.only(top: 10),
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: _images.length,
                  itemBuilder: (context, index) {
                    return Stack(
                      children: [
                        Container(
                          margin: const EdgeInsets.only(right: 10),
                          width: 100,
                          decoration: BoxDecoration(
                            border: Border.all(color: Colors.grey),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Center(child: Icon(Icons.image, size: 50, color: Colors.grey)), 
                        ),
                        Positioned(
                          right: 0,
                          top: 0,
                          child: IconButton(
                            icon: const Icon(Icons.close, color: Colors.red),
                            onPressed: () => _removeImage(index),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),

            const SizedBox(height: 20),
            const Text('Customer Signature:', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            Container(
              decoration: BoxDecoration(border: Border.all(color: Colors.grey)),
              child: Signature(
                controller: _controller,
                height: 200,
                backgroundColor: Colors.white,
              ),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: () => _controller.clear(),
                  child: const Text('Clear Signature'),
                ),
              ],
            ),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: () async {
                 if (_controller.isNotEmpty) {
                   final Uint8List? signature = await _controller.toPngBytes();
                   if (signature != null) {
                      // Return notes, signature, and images
                      Navigator.of(context).pop({
                        'notes': _notesController.text, 
                        'signature': signature,
                        'images': _images // Pass XFile list back
                      });
                   }
                 } else {
                   ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Signature required')));
                 }
              },
              style: ElevatedButton.styleFrom(backgroundColor: Colors.blue, minimumSize: const Size(double.infinity, 50)),
              child: const Text('Complete Job', style: TextStyle(color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }
}
