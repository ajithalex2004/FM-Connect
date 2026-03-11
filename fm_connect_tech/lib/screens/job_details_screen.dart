import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/job_service.dart';
import 'safety_checklist_screen.dart';
import 'job_report_screen.dart';
import 'inventory_screen.dart';

class JobDetailsScreen extends StatefulWidget {
  final int jobId;
  const JobDetailsScreen({super.key, required this.jobId});

  @override
  State<JobDetailsScreen> createState() => _JobDetailsScreenState();
}

class _JobDetailsScreenState extends State<JobDetailsScreen> {
  bool _isLoading = false;

  dynamic get _job {
    return Provider.of<JobService>(context, listen: false).jobs.firstWhere((j) => j['id'] == widget.jobId);
  }

  void _updateStatus(String newStatus) async {
    setState(() => _isLoading = true);
    try {
      await Provider.of<JobService>(context, listen: false).updateStatus(widget.jobId, newStatus);
      setState(() {});
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _openMap() async {
    final location = _job['location'] ?? '';
    if (location.isNotEmpty) {
       final url = Uri.parse('https://www.google.com/maps/search/?api=1&query=$location');
       if (await canLaunchUrl(url)) {
         await launchUrl(url);
       } else {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not open maps')));
       }
    }
  }

  @override
  Widget build(BuildContext context) {
    final job = _job;
    final status = job['status'];

    return Scaffold(
      appBar: AppBar(title: Text('Job #${job['id']}')),
      body: _isLoading 
        ? const Center(child: CircularProgressIndicator()) 
        : SingleChildScrollView(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header Info
                Text(job['title'], style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Chip(label: Text(job['priority'], style: const TextStyle(color: Colors.white)), backgroundColor: Colors.red),
                    const SizedBox(width: 8),
                    Chip(label: Text(status), backgroundColor: Colors.grey[300]),
                  ],
                ),
                const Divider(height: 30),

                // Details
                ListTile(
                  leading: const Icon(Icons.location_on),
                  title: const Text('Location'),
                  subtitle: Text(job['location'] ?? 'Unknown'),
                  trailing: IconButton(
                    icon: const Icon(Icons.navigation, color: Colors.blue),
                    onPressed: job['vehicle_id'] != null ? _openMap : null, // Only if vehicle assigned? Or always? Check requirement. 
                    // Requirement: "Navigate" button (using url_launcher) is enabled after a vehicle is assigned.
                  ),
                ),
                 ListTile(
                  leading: const Icon(Icons.calendar_today),
                  title: const Text('Due Date'),
                  subtitle: Text(job['service_needed'] ?? 'ASAP'),
                ),
                const Divider(height: 30),

                // Workflow Actions
                const Text('Workflow Actions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 12,
                  runSpacing: 12,
                  children: [
                    if (status == 'Assigned')
                      ElevatedButton(onPressed: () => _updateStatus('Accepted'), child: const Text('Accept Job')),
                    
                    if (status == 'Accepted') ...[
                      ElevatedButton(onPressed: () => _updateStatus('Vehicle Assigned'), child: const Text('Assign Vehicle')),
                      // Note: In real app, this would open a dialog to select vehicle. For now, simulate.
                    ],

                    if (['Vehicle Assigned', 'En Route'].contains(status))
                      ElevatedButton(
                        onPressed: () => _updateStatus('En Route'), 
                        // Typically En Route is clicked after vehicle assigned.
                        child: const Text('En Route')
                      ),

                     if (status == 'En Route')
                      ElevatedButton(onPressed: () => _updateStatus('Reached on Site'), child: const Text('Reached on Site')),

                     if (status == 'Reached on Site')
                      ElevatedButton(onPressed: () => _updateStatus('Job Started'), child: const Text('Start Job')),
                  ],
                ),
                
                const Divider(height: 30),
                // Task Management Section (Enabled after Job Started)
                const Text('Task Management', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 10),
                
                ListTile(
                  leading: const Icon(Icons.playlist_add_check),
                  title: const Text('Safety Checklist'),
                  trailing: const Icon(Icons.arrow_forward),
                  enabled: ['Job Started', 'Completed'].contains(status),
                  onTap: () async {
                    final result = await Navigator.of(context).pushNamed(SafetyChecklistScreen.routeName);
                    if (result == true) {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Safety Checklist Passed')));
                    }
                  },
                ),
                 ListTile(
                  leading: const Icon(Icons.inventory),
                  title: const Text('Register Inventory Used'),
                  trailing: const Icon(Icons.arrow_forward),
                  enabled: ['Job Started', 'Completed'].contains(status),
                  onTap: () {
                     Navigator.of(context).pushNamed(
                       InventoryScreen.routeName,
                       arguments: {'jobId': job['id']},
                     );
                  },
                ),
                 ListTile(
                  leading: const Icon(Icons.assignment),
                  title: const Text('Job Report & E-Sign'),
                  trailing: const Icon(Icons.arrow_forward),
                  enabled: ['Job Started', 'Completed'].contains(status),
                  onTap: () async {
                     final result = await Navigator.of(context).pushNamed(
                       JobReportScreen.routeName,
                       arguments: job['id'], // Passing int directly
                     );
                     if (result != null) {
                        _updateStatus('Completed');
                        Navigator.of(context).pop(); // Go back to list
                     }
                  },
                ),
              ],
            ),
          ),
    );
  }
}
