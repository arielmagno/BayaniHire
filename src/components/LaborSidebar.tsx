import React, { useState } from 'react';
import { 
  ChevronDown, 
  ChevronRight,
  HardHat,
  Home,
  Truck,
  Wrench,
  Monitor,
  BoxSelect,
  Users,
  Mic2,
  Speaker,
  Gamepad2,
  Package,
  Layers,
  Heart
} from 'lucide-react';

interface CategoryItem {
  id: string;
  label: string;
}

interface CategoryGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  items: CategoryItem[];
}

const LABOR_SERVICES: CategoryGroup[] = [
  {
    id: 'construction',
    label: 'Construction',
    icon: <HardHat className="w-4 h-4" />,
    items: [
      { id: 'Masonry', label: 'Masonry & Concrete' },
      { id: 'Carpentry', label: 'Carpentry' },
      { id: 'Painting', label: 'Painting' },
      { id: 'Roofing', label: 'Roofing' },
      { id: 'Welding', label: 'Welding' },
    ]
  },
  {
    id: 'technical',
    label: 'Technical',
    icon: <Wrench className="w-4 h-4" />,
    items: [
      { id: 'Electrical', label: 'Electrical' },
      { id: 'Plumbing', label: 'Plumbing' },
      { id: 'Maintenance', label: 'Aircon Services' },
      { id: 'IT', label: 'IT/Computer' },
    ]
  },
  {
    id: 'home',
    label: 'Home & Logistics',
    icon: <Home className="w-4 h-4" />,
    items: [
      { id: 'Cleaning', label: 'Cleaning' },
      { id: 'Pest Control', label: 'Pest Control' },
      { id: 'Moving', label: 'Lipat-Bahay' },
      { id: 'Lifting', label: 'Heavy Lifting' },
    ]
  }
];

const RENT_ITEMS: CategoryGroup[] = [
  {
    id: 'entertainment',
    label: 'Entertainment',
    icon: <Monitor className="w-4 h-4" />,
    items: [
      { id: 'Audio', label: 'Audio & Speakers' },
      { id: 'Karaoke', label: 'Karaoke Set' },
      { id: 'Projector', label: 'Projector/Theater' },
      { id: 'Gaming', label: 'Gaming Consoles' },
    ]
  },
  {
    id: 'houseware',
    label: 'Houseware & Tools',
    icon: <Package className="w-4 h-4" />,
    items: [
      { id: 'Tools', label: 'Power Tools' },
      { id: 'Gardening', label: 'Gardening Tools' },
      { id: 'Kitchen', label: 'Kitchen Appliances' },
      { id: 'Outdoor', label: 'Outdoor Gear' },
    ]
  }
];

const OTHER_SERVICES: CategoryGroup[] = [
  {
    id: 'lifestyle',
    label: 'Life & Care',
    icon: <Users className="w-4 h-4" />,
    items: [
      { id: 'Nanny', label: 'Nanny/Caregiver' },
      { id: 'Tutoring', label: 'Tutoring Services' },
      { id: 'Beauty', label: 'Hairstylist/Beauty' },
      { id: 'Others', label: 'General/Others' },
    ]
  }
];

interface LaborSidebarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export function LaborSidebar({ selectedCategory, onSelectCategory }: LaborSidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<string[]>([
    'construction', 'technical', 'home', 'entertainment', 'houseware', 'lifestyle'
  ]);

  const toggleGroup = (id: string) => {
    setExpandedGroups(prev => 
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  const renderSection = (title: string, groups: CategoryGroup[], icon: React.ReactNode, color: string) => (
    <div className="mb-6">
      <div className={`flex items-center gap-2 px-3 mb-3`}>
        <div className={`w-1 h-4 rounded-full ${color}`}></div>
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{title}</h4>
      </div>
      <div className="space-y-1">
        {groups.map(group => (
          <div key={group.id} className="space-y-1">
            <button
              onClick={() => toggleGroup(group.id)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-500 group-hover:bg-bayanihan-teal/10 group-hover:text-bayanihan-teal transition-colors">
                  {group.icon}
                </div>
                <span className="text-sm font-bold text-gray-700">{group.label}</span>
              </div>
              {expandedGroups.includes(group.id) ? (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-400" />
              )}
            </button>
            
            {expandedGroups.includes(group.id) && (
              <div className="pl-11 pr-2 space-y-0.5 pb-2">
                {group.items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => onSelectCategory(item.id)}
                    className={`w-full text-left py-2 px-3 rounded-lg text-[13px] transition-all ${
                      selectedCategory === item.id 
                        ? 'bg-bayanihan-teal/10 text-bayanihan-teal font-bold' 
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-full bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm p-3">
      <div className="p-3 border-b border-gray-50 flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-bayanihan-teal" />
          <h3 className="font-display font-bold text-gray-900">Explore</h3>
        </div>
        <button 
          onClick={() => onSelectCategory('All')}
          className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full transition-colors ${selectedCategory === 'All' ? 'bg-bayanihan-teal text-white' : 'bg-gray-100 text-gray-400 hover:text-gray-600'}`}
        >
          View All
        </button>
      </div>
      
      <div className="overflow-y-auto max-h-[calc(100vh-250px)] pr-1 custom-scrollbar">
        {renderSection("Labor Services", LABOR_SERVICES, <HardHat />, "bg-bayanihan-teal")}
        {renderSection("Rent Items", RENT_ITEMS, <Package />, "bg-mango-yellow")}
        {renderSection("Support & Care", OTHER_SERVICES, <Heart />, "bg-pink-500")}
      </div>
    </div>
  );
}
