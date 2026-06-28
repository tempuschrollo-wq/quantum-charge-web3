import { GearDisplay } from '@/components/gear/GearDisplay';
import { GearUpgradePanel } from '@/components/gear/GearUpgradePanel';
import { ArchetypePanel } from '@/components/archetype/ArchetypePanel';

export function GearPage() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GearDisplay />
        <GearUpgradePanel />
      </div>
      <ArchetypePanel />
    </div>
  );
}
