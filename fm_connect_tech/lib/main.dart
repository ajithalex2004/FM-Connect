import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'screens/login_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/active_jobs_screen.dart';
import 'screens/job_history_screen.dart';
import 'screens/inventory_screen.dart';
import 'screens/safety_checklist_screen.dart';
import 'screens/job_report_screen.dart';
import 'services/auth_service.dart';
import 'services/job_service.dart';

import 'screens/asset_list_screen.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (ctx) => AuthService()),
        ChangeNotifierProxyProvider<AuthService, JobService>(
          create: (ctx) => JobService(null, []),
          update: (ctx, auth, previous) => JobService(auth, previous == null ? [] : previous.jobs),
        ),
      ],
      child: Consumer<AuthService>(
        builder: (ctx, auth, _) => MaterialApp(
          title: 'FM Connect Tech',
          theme: ThemeData(
            primarySwatch: Colors.blue,
            visualDensity: VisualDensity.adaptivePlatformDensity,
          ),
          home: auth.isAuth 
                ? const DashboardScreen() 
                : FutureBuilder(
                    future: auth.tryAutoLogin(),
                    builder: (ctx, authResultSnapshot) => 
                        authResultSnapshot.connectionState == ConnectionState.waiting 
                        ? const Scaffold(body: Center(child: CircularProgressIndicator()))
                        : const LoginScreen(),
                  ),
          routes: {
            DashboardScreen.routeName: (ctx) => const DashboardScreen(),
            ActiveJobsScreen.routeName: (ctx) => const ActiveJobsScreen(),
            JobHistoryScreen.routeName: (ctx) => const JobHistoryScreen(),
            InventoryScreen.routeName: (ctx) => const InventoryScreen(),
            SafetyChecklistScreen.routeName: (ctx) => const SafetyChecklistScreen(),
            JobReportScreen.routeName: (ctx) => const JobReportScreen(),
            AssetListScreen.routeName: (ctx) => const AssetListScreen(),
          },
        ),
      ),
    );
  }
}
