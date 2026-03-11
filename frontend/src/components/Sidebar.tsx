import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Package, Users, Monitor, Settings, FileText, Layers, Building, Siren } from 'lucide-react';

const Sidebar: React.FC = () => {
    const [isCollapsed, setIsCollapsed] = React.useState(false);

    const navItems = [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['manager', 'admin', 'technician'] },
        { name: 'Request List', path: '/requests', icon: ClipboardList, roles: ['manager', 'admin', 'technician', 'tenant'] },
        { name: 'Request History', path: '/requests/history', icon: ClipboardList, roles: ['manager', 'admin', 'technician'] },
        { name: 'Inventory', path: '/inventory', icon: Package, roles: ['manager', 'admin', 'technician'] },
        { name: 'Technicians', path: '/technicians', icon: Users, roles: ['manager', 'admin'] },
        { name: 'Skill Sets', path: '/skill-sets', icon: Users, roles: ['manager', 'admin'] },
        { name: 'Assets', path: '/assets', icon: Monitor, roles: ['manager', 'admin', 'technician'] },
        { name: 'Properties', path: '/properties', icon: Building, roles: ['manager', 'admin'] },
        { name: 'PPM', path: '/ppm', icon: Settings, roles: ['manager', 'admin'] },
        { name: 'Service Master', path: '/service-master', icon: Layers, roles: ['manager', 'admin'] },
        { name: 'Corporate Master', path: '/corporates', icon: Building, roles: ['manager', 'admin'] },
        { name: 'Invoices', path: '/invoices', icon: FileText, roles: ['manager', 'admin'] },

        { name: 'Command & Control Centre', path: '/aims/command-center', icon: Siren, roles: ['manager', 'admin', 'technician'] },
    ];

    return (
        <aside className={`bg-white ${isCollapsed ? 'w-20' : 'w-64'} min-h-screen flex-shrink-0 border-r border-gray-200 transition-all duration-300 relative`}>
            {/* Toggle Button */}
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="absolute -right-3 top-10 bg-white border border-gray-200 rounded-full p-1 shadow-md hover:bg-gray-50 z-50 text-gray-500"
                title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transform transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
                >
                    <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
            </button>

            <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-xl">F</span>
                </div>
                {!isCollapsed && <span className="ml-3 text-xl font-bold text-gray-800 tracking-tight whitespace-nowrap">FM Connect</span>}
            </div>

            <nav className="mt-6 px-4 space-y-1">
                {!isCollapsed && <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">Main Menu</div>}
                {navItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        title={isCollapsed ? item.name : ''}
                        className={({ isActive }) =>
                            `group flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-4'} py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`
                        }
                    >
                        <item.icon className={`${isCollapsed ? '' : 'mr-3'} h-5 w-5 flex-shrink-0`} />
                        {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
                    </NavLink>
                ))}

                <div className="mt-8">
                    {!isCollapsed && <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">Settings</div>}
                    <a href="#" className={`group flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-4'} py-2.5 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-50 hover:text-gray-900`}>
                        <Settings className={`${isCollapsed ? '' : 'mr-3'} h-5 w-5 flex-shrink-0`} />
                        {!isCollapsed && <span>Settings</span>}
                    </a>
                </div>
            </nav>
        </aside>
    );
};

export default Sidebar;
