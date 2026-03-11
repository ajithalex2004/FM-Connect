import 'package:flutter/material.dart';

class SafetyChecklistScreen extends StatefulWidget {
  static const routeName = '/safety-checklist';
  const SafetyChecklistScreen({super.key});

  @override
  State<SafetyChecklistScreen> createState() => _SafetyChecklistScreenState();
}

class _SafetyChecklistScreenState extends State<SafetyChecklistScreen> {
  bool _ppeChecked = false;
  bool _hazardsChecked = false;
  bool _toolsChecked = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Safety Checklist')),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
             CheckboxListTile(
               title: const Text('PPE Verified (Safety Shoes, Helmet, Vest)'),
               value: _ppeChecked,
               onChanged: (val) => setState(() => _ppeChecked = val!),
             ),
             CheckboxListTile(
               title: const Text('Work Area Hazard Inspection Complete'),
               value: _hazardsChecked,
               onChanged: (val) => setState(() => _hazardsChecked = val!),
             ),
             CheckboxListTile(
               title: const Text('Tools & Equipment Safe for Use'),
               value: _toolsChecked,
               onChanged: (val) => setState(() => _toolsChecked = val!),
             ),
             const Spacer(),
             ElevatedButton(
               onPressed: (_ppeChecked && _hazardsChecked && _toolsChecked) 
                ? () {
                    Navigator.of(context).pop(true); // Return true to indicate checklist passed
                  }
                : null,
               style: ElevatedButton.styleFrom(
                 minimumSize: const Size(double.infinity, 50),
                 backgroundColor: Colors.green,
               ),
               child: const Text('Confirm & Continue'),
             ),
          ],
        ),
      ),
    );
  }
}
