import { DriverWebShell } from '@/components/DriverChrome';
import { DriverCockpit } from '@/components/DriverCockpit';

export default function DriverAccueilPage() {
  return (
    <DriverWebShell active="dashboard">
      <DriverCockpit />
    </DriverWebShell>
  );
}
