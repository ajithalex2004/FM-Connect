import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../widgets/app_drawer.dart';
import '../services/job_service.dart';
import '../services/auth_service.dart';

class DashboardScreen extends StatefulWidget {
  static const routeName = '/dashboard';
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  var _isInit = true;
  var _isLoading = false;

  @override
  void didChangeDependencies() {
    if (_isInit) {
      setState(() {
        _isLoading = true;
      });
      Provider.of<JobService>(context).fetchJobs().then((_) {
        setState(() {
          _isLoading = false;
        });
      }).catchError((error) {
         setState(() {
          _isLoading = false;
        });
      });
    }
    _isInit = false;
    super.didChangeDependencies();
  }

  @override
  Widget build(BuildContext context) {
    final jobService = Provider.of<JobService>(context);
    final activeJobsCount = jobService.activeJobs.length;
    final userName = Provider.of<AuthService>(context).user?['name'] ?? 'Technician';

    return Scaffold(
      appBar: AppBar(title: const Text('Dashboard')),
      drawer: const AppDrawer(),
      body: _isLoading 
        ? const Center(child: CircularProgressIndicator()) 
        : Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Welcome, $userName', style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 20),
                Card(
                  elevation: 4,
                  color: Colors.blueAccent,
                  child: Padding(
                    padding: const EdgeInsets.all(20.0),
                    child: Column(
                      children: [
                        const Text('Active Jobs', style: TextStyle(color: Colors.white, fontSize: 18)),
                        const SizedBox(height: 10),
                        Text(activeJobsCount.toString(), style: const TextStyle(color: Colors.white, fontSize: 32, fontWeight: FontWeight.bold)),
                      ],
                    ),
                  ),
                ),
                // Add more KPIs here
              ],
            ),
          ),
    );
  }
}
