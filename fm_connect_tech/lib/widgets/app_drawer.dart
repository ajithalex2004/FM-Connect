import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/auth_service.dart';
import '../screens/dashboard_screen.dart';
import '../screens/active_jobs_screen.dart';
import '../screens/job_history_screen.dart';
import '../screens/inventory_screen.dart';

class AppDrawer extends StatelessWidget {
  const AppDrawer({super.key});

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: Column(
        children: [
          AppBar(
            title: const Text('Menu'),
            automaticallyImplyLeading: false,
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.dashboard),
            title: const Text('Dashboard'),
            onTap: () => Navigator.of(context).pushReplacementNamed(DashboardScreen.routeName),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.work),
            title: const Text('Active Jobs'),
            onTap: () => Navigator.of(context).pushReplacementNamed(ActiveJobsScreen.routeName),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.history),
            title: const Text('Job History'),
            onTap: () => Navigator.of(context).pushReplacementNamed(JobHistoryScreen.routeName),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.inventory),
            title: const Text('My Inventory'),
            onTap: () => Navigator.of(context).pushReplacementNamed(InventoryScreen.routeName),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.devices_other),
            title: const Text('Assets'),
            onTap: () => Navigator.of(context).pushReplacementNamed('/assets'),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.exit_to_app),
            title: const Text('Logout'),
            onTap: () {
              Navigator.of(context).pop();
              Navigator.of(context).pushReplacementNamed('/');
              Provider.of<AuthService>(context, listen: false).logout();
            },
          ),
        ],
      ),
    );
  }
}
