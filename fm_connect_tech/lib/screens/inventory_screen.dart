import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:fm_connect_tech/services/inventory_service.dart';
import 'package:fm_connect_tech/services/auth_service.dart';
import '../widgets/app_drawer.dart';

class InventoryScreen extends StatefulWidget {
  static const routeName = '/inventory';

  const InventoryScreen({super.key});

  @override
  State<InventoryScreen> createState() => _InventoryScreenState();
}

class _InventoryScreenState extends State<InventoryScreen> with SingleTickerProviderStateMixin {
  final InventoryService _inventoryService = InventoryService();
  final AuthService _authService = AuthService();
  
  TabController? _tabController;
  List<dynamic> _onHandItems = [];
  List<dynamic> _pendingItems = [];
  bool _isLoading = true;
  int? _userId;
  int? _jobId;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final args = ModalRoute.of(context)?.settings.arguments;
    if (args is Map<String, dynamic> && args.containsKey('jobId')) {
      _jobId = args['jobId'];
    } else if (args is int) {
       _jobId = args;
    }
  }

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadData();
  }

  Future<void> _loadData() async {
    if (!mounted) return;
    setState(() => _isLoading = true);
    try {
      final userId = await _authService.getUserId();
      if (userId != null) {
        _userId = userId;
        final onHand = await _inventoryService.getOnHandInventory(userId);
        final pending = await _inventoryService.getPendingAssignments(userId);
        if (mounted) {
          setState(() {
            _onHandItems = onHand;
            _pendingItems = pending;
          });
        }
      }
    } catch (e) {
      print('Error loading inventory: $e');
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _acceptAssignment(int id) async {
    try {
      await _inventoryService.acceptAssignment(id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Inventory Accepted!')));
      }
      _loadData(); // Refresh list
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to accept inventory')));
      }
    }
  }

  @override
  void dispose() {
    _tabController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_jobId != null ? 'Use Parts for Job #$_jobId' : 'My Inventory'),
        bottom: TabBar(
          controller: _tabController,
          tabs: const [
            Tab(text: 'On Hand', icon: Icon(Icons.handyman)),
            Tab(text: 'Pending', icon: Icon(Icons.pending_actions)),
          ],
        ),
      ),
      drawer: _jobId == null ? const AppDrawer() : null, // Hide drawer if picking for job
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [
                _buildOnHandList(),
                _buildPendingList(),
              ],
            ),
    );
  }

  Widget _buildOnHandList() {
    if (_onHandItems.isEmpty) {
      return const Center(child: Text('No items on hand.'));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _onHandItems.length,
      itemBuilder: (ctx, i) {
        final item = _onHandItems[i];
        
        final acceptedDateStr = item['accepted_at'];
        final acceptedDisplay = acceptedDateStr != null 
            ? DateFormat('MM/dd/yyyy HH:mm').format(DateTime.parse(acceptedDateStr))
            : 'N/A';

        final assignedDateStr = item['assigned_at'];
        final assignedDisplay = assignedDateStr != null 
            ? DateFormat('MM/dd/yyyy HH:mm').format(DateTime.parse(assignedDateStr))
            : 'N/A';
            
        return Card(
          child: ListTile(
            leading: const CircleAvatar(child: Icon(Icons.inventory_2)),
            title: Text(item['item_name'] ?? 'Unknown Item'),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Qty: ${item['quantity']}'),
                if (_jobId == null) ...[
                   Text('Assigned: $assignedDisplay', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                   Text('Accepted: $acceptedDisplay', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                ]
              ],
            ),
            trailing: _jobId != null
              ? ElevatedButton(
                  onPressed: () => _showUseDialog(item['inventory_id'], item['item_name'], item['quantity']),
                  child: const Text('Use'),
                )
              : IconButton(
                  icon: const Icon(Icons.keyboard_return, color: Colors.red),
                  onPressed: () => _showReturnDialog(item['inventory_id'], item['item_name'], item['quantity']),
                ),
          ),
        );
      },
    );
  }

  Widget _buildPendingList() {
    if (_pendingItems.isEmpty) {
      return const Center(child: Text('No pending assignments.'));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _pendingItems.length,
      itemBuilder: (ctx, i) {
        final item = _pendingItems[i];
         final dateStr = item['created_at'];
        final dateDisplay = dateStr != null 
            ? DateFormat('MM/dd/yyyy HH:mm').format(DateTime.parse(dateStr))
            : 'N/A';

        return Card(
          color: Colors.orange.shade50,
          child: ListTile(
            leading: const Icon(Icons.assignment_late, color: Colors.orange),
            title: Text(item['item_name'] ?? 'Unknown Item'),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Qty: ${item['quantity']}'),
                 Text('Assigned: $dateDisplay', style: const TextStyle(fontSize: 12, color: Colors.grey)),
              ],
            ),
            trailing: ElevatedButton.icon(
              onPressed: () => _acceptAssignment(item['id']),
              icon: const Icon(Icons.check, size: 16),
              label: const Text('Accept'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
              ),
            ),
          ),
        );
      },
    );
  }

  void _showUseDialog(int invId, String name, int maxQty) {
    final qtyController = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Use $name for Job #$_jobId'),
        content: TextField(
          controller: qtyController,
          decoration: const InputDecoration(labelText: 'Quantity Used'),
          keyboardType: TextInputType.number,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
               final qty = int.tryParse(qtyController.text);
               if (qty == null || qty <= 0 || qty > maxQty) {
                 return; // Validation
               }
               Navigator.pop(ctx);
               await _useItem(invId, qty);
            },
            child: const Text('Consume'),
          )
        ],
      ),
    );
  }

  Future<void> _useItem(int invId, int qty) async {
    try {
      if (_jobId == null) return;
      await _inventoryService.useInventory(_jobId!, invId, qty);
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Inventory Recorded!')));
      }
      _loadData(); 
    } catch (e) {
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
      }
    }
  }

  void _showReturnDialog(int invId, String name, int maxQty) {
    final qtyController = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Return $name'),
        content: TextField(
          controller: qtyController,
          decoration: const InputDecoration(labelText: 'Quantity to Return'),
          keyboardType: TextInputType.number,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
               final qty = int.tryParse(qtyController.text);
               if (qty == null || qty <= 0 || qty > maxQty) {
                 return;
               }
               Navigator.pop(ctx);
               await _returnItem(invId, qty);
            },
            child: const Text('Submit Return'),
          )
        ],
      ),
    );
  }

  Future<void> _returnItem(int invId, int qty) async {
     try {
      if (_userId == null) return;
      await _inventoryService.returnInventory(invId, qty);
       if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Return Requested!')));
      }
    } catch (e) {
       if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to request return')));
      }
    }
  }
}
