import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../widgets/app_drawer.dart';
import '../services/job_service.dart';

class JobHistoryScreen extends StatelessWidget {
  static const routeName = '/job-history';
  const JobHistoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Job History')),
      drawer: const AppDrawer(),
      body: Consumer<JobService>(
        builder: (ctx, jobService, _) {
          final jobs = jobService.historyJobs;
          if (jobs.isEmpty) return const Center(child: Text('No completed jobs yet.'));
           return ListView.builder(
             itemCount: jobs.length,
             itemBuilder: (ctx, i) => ListTile(
               title: Text(jobs[i]['title'] ?? 'No Title'),
               subtitle: Text('Completed on: ${jobs[i]['updated_at']}'),
               leading: const Icon(Icons.check_circle, color: Colors.green),
             ),
           );
        },
      ),
    );
  }
}
