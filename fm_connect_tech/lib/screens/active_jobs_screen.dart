import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../widgets/app_drawer.dart';
import '../services/job_service.dart';
import 'job_details_screen.dart';

class ActiveJobsScreen extends StatelessWidget {
  static const routeName = '/active-jobs';
  const ActiveJobsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Active Jobs')),
      drawer: const AppDrawer(),
      body: FutureBuilder(
        future: Provider.of<JobService>(context, listen: false).fetchJobs(),
        builder: (ctx, snapshot) => snapshot.connectionState == ConnectionState.waiting
            ? const Center(child: CircularProgressIndicator())
            : Consumer<JobService>(
                builder: (ctx, jobService, _) {
                   final jobs = jobService.activeJobs;
                   if (jobs.isEmpty) {
                     return const Center(child: Text('No active jobs assigned.'));
                   }
                   return ListView.builder(
                    itemCount: jobs.length,
                    itemBuilder: (ctx, i) => ListTile(
                      title: Text(jobs[i]['title'] ?? 'No Title'),
                      subtitle: Text('${jobs[i]['priority']} - ${jobs[i]['status']}'),
                      trailing: const Icon(Icons.arrow_forward_ios),
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (ctx) => JobDetailsScreen(jobId: jobs[i]['id']),
                          ),
                        );
                      },
                    ),
                   );
                },
              ),
      ),
    );
  }
}
