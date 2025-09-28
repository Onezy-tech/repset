'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  BookOpen,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Info,
  Lightbulb,
  Monitor,
  Network,
  Search,
  Settings,
  Shield,
  Terminal,
  Users,
  Video,
  Wrench
} from 'lucide-react';
import { toast } from 'sonner';

interface InstallationHelpSystemProps {
  gymId: string;
}

interface HelpSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
  content: HelpContent[];
}

interface HelpContent {
  id: string;
  title: string;
  type: 'guide' | 'faq' | 'troubleshooting' | 'video' | 'command';
  content: string;
  command?: string;
  link?: string;
  tags: string[];
}

export function InstallationHelpSystem({ gymId }: InstallationHelpSystemProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('getting-started');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const toggleExpanded = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const helpSections: HelpSection[] = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      icon: <Lightbulb className="h-5 w-5" />,
      description: 'Quick start guide and basic concepts',
      content: [
        {
          id: 'what-is-bridge',
          title: 'What is the RepSet Bridge?',
          type: 'guide',
          content: `The RepSet Bridge is a Windows service that connects your biometric devices (fingerprint scanners, RFID readers) to the RepSet cloud platform. It enables real-time member check-ins and access control for your gym.

**Key Features:**
- Automatic device discovery and configuration
- Real-time member check-in synchronization
- Offline operation with data queuing
- Secure encrypted communication
- Windows service integration
- Support for multiple device types`,
          tags: ['overview', 'features', 'introduction']
        },
        {
          id: 'installation-overview',
          title: 'Installation Process Overview',
          type: 'guide',
          content: `The installation process is designed to be simple and automated:

**Step 1: Generate Command**
- Log into your RepSet admin dashboard
- Navigate to Bridge Management
- Click "Generate Installation Command"
- Copy the generated PowerShell command

**Step 2: Run Installation**
- Open PowerShell as Administrator
- Paste and run the command
- Wait 2-5 minutes for completion

**Step 3: Verification**
- Bridge service starts automatically
- Devices are discovered and configured
- Connection to platform is established

The entire process is automated and requires no technical expertise.`,
          tags: ['installation', 'overview', 'process']
        },
        {
          id: 'system-requirements',
          title: 'System Requirements',
          type: 'guide',
          content: `**Minimum Requirements:**
- Windows 10 (1809+) or Windows Server 2019+
- .NET Framework 4.7.2 or later
- PowerShell 5.1 or later
- Administrator privileges
- 2 GB RAM, 500 MB disk space
- Internet connection

**Recommended:**
- Windows 10/11 Pro or Windows Server 2022
- 8 GB RAM, 2 GB disk space
- Gigabit Ethernet connection
- UPS for continuous operation

**Network Requirements:**
- Outbound HTTPS (443) to github.com and *.repset.com
- Local network access to biometric devices
- Firewall configured for device communication`,
          tags: ['requirements', 'system', 'hardware', 'network']
        }
      ]
    },
    {
      id: 'installation',
      title: 'Installation Guide',
      icon: <Download className="h-5 w-5" />,
      description: 'Step-by-step installation instructions',
      content: [
        {
          id: 'pre-installation',
          title: 'Pre-Installation Checklist',
          type: 'guide',
          content: `Before starting installation, verify these requirements:

**System Preparation:**
□ Windows 10/11 or Server 2019+ (64-bit)
□ Administrator account access
□ Internet connection active
□ Antivirus temporarily disabled (recommended)
□ Windows updates installed

**Network Preparation:**
□ Biometric devices powered on and connected
□ Device IP addresses documented
□ Firewall configured for outbound HTTPS
□ Proxy settings configured (if applicable)

**Device Preparation:**
□ Devices configured for TCP/IP communication
□ Real-time events enabled on devices
□ Communication passwords documented
□ Device web interfaces accessible`,
          tags: ['preparation', 'checklist', 'requirements']
        },
        {
          id: 'installation-steps',
          title: 'Installation Steps',
          type: 'guide',
          content: `**Step 1: Generate Installation Command**
1. Log into RepSet admin dashboard
2. Navigate to your gym's Bridge Management section
3. Click "Generate Installation Command"
4. Copy the generated PowerShell command

**Step 2: Prepare Windows System**
1. Press Win + X and select "Windows PowerShell (Admin)"
2. Click "Yes" on the UAC prompt
3. Verify administrator privileges:

\`([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")\`

**Step 3: Run Installation**
1. Paste the installation command in PowerShell
2. Press Enter to start installation
3. Wait for completion (2-5 minutes)
4. Look for "Installation completed successfully" message

**Step 4: Verify Installation**
1. Check service status:`,
          command: 'Get-Service -Name "RepSetBridge"',
          tags: ['installation', 'steps', 'powershell']
        },
        {
          id: 'post-installation',
          title: 'Post-Installation Verification',
          type: 'guide',
          content: `After installation completes, verify everything is working:

**Service Verification:**
\`Get-Service -Name "RepSetBridge"\`

**Device Discovery Verification:**
Check the installation log for discovered devices:
\`Get-Content "C:\\Program Files\\RepSet\\Bridge\\logs\\installation.log" | Select-Object -Last 20\`

**Platform Connection Verification:**
The bridge should automatically connect to the platform. Check the admin dashboard for bridge status.

**Test Device Communication:**
Try a test check-in on one of your biometric devices to verify end-to-end functionality.`,
          tags: ['verification', 'testing', 'post-installation']
        }
      ]
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting',
      icon: <Wrench className="h-5 w-5" />,
      description: 'Common issues and solutions',
      content: [
        {
          id: 'powershell-policy',
          title: 'PowerShell Execution Policy Error',
          type: 'troubleshooting',
          content: `**Error:** "Execution of scripts is disabled on this system"

**Cause:** PowerShell execution policy prevents running scripts

**Solution 1 - Temporary Bypass:**
\`Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force\`

**Solution 2 - Set RemoteSigned Policy:**
\`Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force\`

**Verification:**
\`Get-ExecutionPolicy -List\``,
          tags: ['powershell', 'policy', 'security', 'error']
        },
        {
          id: 'admin-privileges',
          title: 'Administrator Privileges Required',
          type: 'troubleshooting',
          content: `**Error:** "Access denied" or "Requested operation requires elevation"

**Cause:** Installation requires administrator privileges

**Solution:**
1. Close current PowerShell window
2. Press Win + X
3. Select "Windows PowerShell (Admin)" or "Terminal (Admin)"
4. Click "Yes" on UAC prompt
5. Re-run installation command

**Verify Administrator Status:**`,
          command: '([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")',
          tags: ['admin', 'privileges', 'access', 'error']
        },
        {
          id: 'network-issues',
          title: 'Network Connectivity Problems',
          type: 'troubleshooting',
          content: `**Symptoms:** Download failures, connection timeouts, DNS errors

**Diagnostic Commands:**
\`Test-NetConnection -ComputerName github.com -Port 443\`

Test platform connectivity:
\`Test-NetConnection -ComputerName api.repset.com -Port 443\`

**Common Solutions:**

**Firewall Issues:**
- Temporarily disable Windows Firewall
- Add exceptions for PowerShell and bridge executable
- Configure corporate firewall for HTTPS access

**Proxy Configuration:**
\`[System.Net.WebRequest]::DefaultWebProxy.Credentials = [System.Net.CredentialCache]::DefaultCredentials\`

**DNS Issues:**
- Flush DNS cache: ipconfig /flushdns
- Try alternative DNS servers (8.8.8.8, 1.1.1.1)
- Check hosts file for blocking entries`,
          tags: ['network', 'connectivity', 'firewall', 'proxy']
        },
        {
          id: 'service-issues',
          title: 'Service Installation or Startup Issues',
          type: 'troubleshooting',
          content: `**Service Won't Install:**
1. Check for existing service:
\`Get-Service -Name "RepSetBridge" -ErrorAction SilentlyContinue\`

2. Remove existing service if found:
\`sc.exe delete "RepSetBridge"\`

**Service Won't Start:**
1. Check service status:
\`Get-Service -Name "RepSetBridge" | Select-Object Name, Status, StartType\`

2. Check Windows Event Log:
\`Get-EventLog -LogName System -Source "Service Control Manager" -Newest 10 | Where-Object { $_.Message -like "*RepSetBridge*" }\`

3. Try manual start:
\`Start-Service -Name "RepSetBridge"\`

**Service Crashes:**
- Check application event log for errors
- Verify .NET Framework installation
- Check configuration file validity
- Review bridge log files for errors`,
          tags: ['service', 'installation', 'startup', 'crash']
        }
      ]
    },
    {
      id: 'devices',
      title: 'Device Configuration',
      icon: <Monitor className="h-5 w-5" />,
      description: 'Biometric device setup and configuration',
      content: [
        {
          id: 'supported-devices',
          title: 'Supported Device Types',
          type: 'guide',
          content: `**ZKTeco Devices:**
- Models: K40, K50, F18, F19, F22 series
- Connection: TCP/IP (Port 4370)
- Protocol: ZKTeco SDK
- Requirements: Firmware 6.60+

**ESSL Devices:**
- Models: X990, Biomax N-BM5, K21 series
- Connection: HTTP (Ports 80, 8080)
- Protocol: HTTP API
- Requirements: Web interface enabled

**Realtime Devices:**
- Models: T502, T503, RS10 series
- Connection: TCP (Ports 5005, 9999)
- Protocol: Realtime SDK
- Requirements: Network communication enabled

**Generic Wiegand:**
- Connection: Serial/USB converter
- Protocol: Wiegand 26/34 bit
- Requirements: Compatible serial interface`,
          tags: ['devices', 'compatibility', 'models']
        },
        {
          id: 'device-discovery',
          title: 'Automatic Device Discovery',
          type: 'guide',
          content: `The bridge automatically discovers devices during installation:

**Discovery Process:**
1. Scans local network interfaces
2. Tests common biometric device ports
3. Attempts device identification
4. Generates configuration for working devices
5. Tests connectivity and adds to config

**Discovery Results:**
Check the installation log to see discovered devices:
\`Get-Content "C:\\Program Files\\RepSet\\Bridge\\logs\\installation.log" | Select-String "discovered\\|found\\|configured"\`

**Manual Device Addition:**
If devices aren't auto-discovered, add them manually to config.yaml:

\`\`\`yaml
enabled_adapters:
  - my_zkteco_device

adapter_configs:
  my_zkteco_device:
    device_type: zkteco
    connection: tcp
    device_config:
      ip: "192.168.1.100"
      port: "4370"
      comm_password: "0"
    sync_interval: 10
\`\`\``,
          tags: ['discovery', 'automatic', 'configuration']
        },
        {
          id: 'device-troubleshooting',
          title: 'Device Connection Troubleshooting',
          type: 'troubleshooting',
          content: `**Device Not Discovered:**

1. **Check Network Connectivity:**
\`Test-NetConnection -ComputerName 192.168.1.100 -Port 4370\`

2. **Verify Device Settings:**
- Ensure TCP/IP communication is enabled
- Check device IP address and port
- Verify communication password
- Enable real-time events

3. **Test Device Web Interface:**
Try accessing device web interface in browser:
- ZKTeco: http://192.168.1.100
- ESSL: http://192.168.1.100 or http://192.168.1.100:8080

**Device Connects But No Data:**
- Check if real-time events are enabled
- Verify member enrollment on device
- Check device time synchronization
- Review bridge logs for errors:
\`Get-Content "C:\\Program Files\\RepSet\\Bridge\\logs\\bridge.log" | Select-Object -Last 50\``,
          tags: ['devices', 'troubleshooting', 'connectivity']
        }
      ]
    },
    {
      id: 'security',
      title: 'Security & Privacy',
      icon: <Shield className="h-5 w-5" />,
      description: 'Security features and privacy considerations',
      content: [
        {
          id: 'data-security',
          title: 'Data Security Overview',
          type: 'guide',
          content: `**Data Protection:**
- Biometric templates stored locally only
- No raw biometric images stored or transmitted
- All platform communication encrypted with HTTPS/TLS 1.2+
- Configuration files encrypted at rest
- HMAC-SHA256 signatures for message authentication

**Privacy Compliance:**
- GDPR compliant biometric data processing
- Local processing minimizes data exposure
- Audit trails for all access events
- Data retention policies configurable
- Member data deletion capabilities

**Network Security:**
- Encrypted communication channels
- Certificate validation for all connections
- Secure credential storage
- Network traffic monitoring capabilities`,
          tags: ['security', 'privacy', 'encryption', 'compliance']
        },
        {
          id: 'security-configuration',
          title: 'Security Configuration',
          type: 'guide',
          content: `**Windows Firewall Configuration:**
The installer automatically configures firewall rules. Manual configuration:
\`New-NetFirewallRule -DisplayName "RepSet Bridge HTTPS" -Direction Outbound -Protocol TCP -RemotePort 443 -Action Allow\`

**Antivirus Exclusions:**
Add these exclusions to prevent interference:
\`Add-MpPreference -ExclusionPath "C:\\Program Files\\RepSet"\`
\`Add-MpPreference -ExclusionProcess "gym-door-bridge.exe"\`

**Service Security:**
- Service runs under Local System account
- Minimal required privileges
- Secure credential storage
- Regular security updates

**Audit Logging:**
- All access events logged
- Security events in Windows Event Log
- Installation and configuration changes tracked
- Log rotation and retention policies`,
          tags: ['security', 'configuration', 'firewall', 'antivirus']
        }
      ]
    },
    {
      id: 'maintenance',
      title: 'Maintenance & Updates',
      icon: <Settings className="h-5 w-5" />,
      description: 'Ongoing maintenance and update procedures',
      content: [
        {
          id: 'routine-maintenance',
          title: 'Routine Maintenance Tasks',
          type: 'guide',
          content: `**Daily (Automatic):**
- Service health monitoring
- Log rotation and cleanup
- Update checks
- Device connectivity verification

**Weekly:**
- Review service status:
\`Get-Service -Name "RepSetBridge" | Select-Object Name, Status, StartType\`
- Check recent logs for errors:
\`Get-Content "C:\\Program Files\\RepSet\\Bridge\\logs\\bridge.log" | Select-Object -Last 100 | Select-String "ERROR\\|WARN"\`

**Monthly:**
- Verify device connectivity
- Review platform dashboard for bridge status
- Check disk space usage
- Test backup and restore procedures

**Quarterly:**
- Review security settings
- Update documentation
- Test disaster recovery procedures
- Performance optimization review`,
          tags: ['maintenance', 'monitoring', 'routine']
        },
        {
          id: 'updates',
          title: 'Updates and Upgrades',
          type: 'guide',
          content: `**Automatic Updates:**
- Bridge checks for updates daily
- Critical security updates applied automatically
- Major version updates require approval
- Update notifications in platform dashboard

**Manual Updates:**
Run the installation command again to update:
1. Generate new installation command
2. Run in PowerShell as Administrator
3. Existing configuration preserved
4. Service restarted with new version

**Update Verification:**
\`Get-Content "C:\\Program Files\\RepSet\\Bridge\\logs\\bridge.log" | Select-String "version\\|update" | Select-Object -Last 10\`

**Rollback Procedures:**
If an update causes issues:
1. Stop the service
2. Restore previous version from backup
3. Restart service
4. Contact support for assistance`,
          tags: ['updates', 'upgrades', 'automatic', 'manual']
        },
        {
          id: 'backup-restore',
          title: 'Backup and Restore',
          type: 'guide',
          content: `**Backup Configuration:**
\`Copy-Item "C:\\Program Files\\RepSet\\Bridge\\config.yaml" "C:\\Backup\\config.yaml.backup"\`

**Backup Database:**
\`Copy-Item "C:\\Program Files\\RepSet\\Bridge\\bridge.db" "C:\\Backup\\bridge.db.backup"\`

**Backup Logs:**
\`Copy-Item "C:\\Program Files\\RepSet\\Bridge\\logs\\*" "C:\\Backup\\logs\\" -Recurse\`

**Restore Configuration:**
\`Copy-Item "C:\\Backup\\config.yaml.backup" "C:\\Program Files\\RepSet\\Bridge\\config.yaml"\`
\`Restart-Service -Name "RepSetBridge"\`

**Automated Backup Script:**
Create a PowerShell script for regular backups:

\`\`\`powershell
$backupPath = "C:\\Backup\\RepSetBridge\\$(Get-Date -Format 'yyyy-MM-dd')"
New-Item -ItemType Directory -Path $backupPath -Force
Copy-Item "C:\\Program Files\\RepSet\\Bridge\\*" $backupPath -Recurse -Exclude "logs"
\`\`\``,
          tags: ['backup', 'restore', 'configuration', 'database']
        }
      ]
    }
  ];

  const filteredContent = helpSections.flatMap(section => 
    section.content.filter(content =>
      content.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      content.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      content.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    ).map(content => ({ ...content, sectionId: section.id, sectionTitle: section.title }))
  );

  const currentSection = helpSections.find(section => section.id === selectedSection);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold flex items-center">
            <BookOpen className="h-6 w-6 mr-2" />
            Installation Help & Documentation
          </h3>
          <p className="text-muted-foreground">
            Comprehensive guide for RepSet Bridge installation and configuration
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Help Topics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {helpSections.map((section) => (
                  <Button
                    key={section.id}
                    variant={selectedSection === section.id ? "secondary" : "ghost"}
                    className="w-full justify-start h-auto p-3"
                    onClick={() => setSelectedSection(section.id)}
                  >
                    <div className="flex items-start space-x-3">
                      {section.icon}
                      <div className="text-left">
                        <div className="font-medium text-sm">{section.title}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {section.description}
                        </div>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => copyToClipboard('Get-Service -Name "RepSetBridge"')}
              >
                <Terminal className="h-4 w-4 mr-2" />
                Check Service Status
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => copyToClipboard('Test-NetConnection -ComputerName api.repset.com -Port 443')}
              >
                <Network className="h-4 w-4 mr-2" />
                Test Connectivity
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => window.open('https://docs.repset.com/bridge/videos', '_blank')}
              >
                <Video className="h-4 w-4 mr-2" />
                Video Tutorials
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="browse" className="space-y-4">
            <TabsList>
              <TabsTrigger value="browse">Browse Topics</TabsTrigger>
              <TabsTrigger value="search">Search Help</TabsTrigger>
            </TabsList>

            <TabsContent value="browse" className="space-y-4">
              {currentSection && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 mb-6">
                    {currentSection.icon}
                    <div>
                      <h2 className="text-2xl font-semibold">{currentSection.title}</h2>
                      <p className="text-muted-foreground">{currentSection.description}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {currentSection.content.map((item) => (
                      <Card key={item.id}>
                        <Collapsible
                          open={expandedItems.has(item.id)}
                          onOpenChange={() => toggleExpanded(item.id)}
                        >
                          <CollapsibleTrigger asChild>
                            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <div className="flex items-center space-x-2">
                                    {item.type === 'guide' && <BookOpen className="h-4 w-4 text-blue-600" />}
                                    {item.type === 'faq' && <HelpCircle className="h-4 w-4 text-green-600" />}
                                    {item.type === 'troubleshooting' && <Wrench className="h-4 w-4 text-orange-600" />}
                                    {item.type === 'video' && <Video className="h-4 w-4 text-purple-600" />}
                                    {item.type === 'command' && <Terminal className="h-4 w-4 text-gray-600" />}
                                    <CardTitle className="text-base">{item.title}</CardTitle>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    {item.tags.slice(0, 2).map((tag) => (
                                      <Badge key={tag} variant="outline" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                {expandedItems.has(item.id) ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="pt-0">
                              <div className="prose prose-sm max-w-none">
                                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                                  {item.content}
                                </div>
                                
                                {item.command && (
                                  <div className="mt-4 bg-gray-900 text-gray-100 p-3 rounded font-mono text-sm">
                                    <div className="flex items-center justify-between">
                                      <code>{item.command}</code>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => item.command && copyToClipboard(item.command)}
                                        className="text-gray-300 hover:text-white"
                                      >
                                        <Copy className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                )}
                                
                                {item.link && (
                                  <div className="mt-4">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => window.open(item.link, '_blank')}
                                    >
                                      <ExternalLink className="h-3 w-3 mr-2" />
                                      Open Link
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="search" className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search help topics, commands, or keywords..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {searchQuery && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Found {filteredContent.length} result{filteredContent.length !== 1 ? 's' : ''} for "{searchQuery}"
                    </p>
                  </div>

                  {filteredContent.length === 0 ? (
                    <Card>
                      <CardContent className="text-center py-8">
                        <Search className="h-8 w-8 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">No results found for your search.</p>
                        <p className="text-sm text-muted-foreground mt-2">
                          Try different keywords or browse topics above.
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {filteredContent.map((item: any) => (
                        <Card key={`${item.sectionId}-${item.id}`}>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className="flex items-center space-x-2">
                                  {item.type === 'guide' && <BookOpen className="h-4 w-4 text-blue-600" />}
                                  {item.type === 'faq' && <HelpCircle className="h-4 w-4 text-green-600" />}
                                  {item.type === 'troubleshooting' && <Wrench className="h-4 w-4 text-orange-600" />}
                                  {item.type === 'video' && <Video className="h-4 w-4 text-purple-600" />}
                                  {item.type === 'command' && <Terminal className="h-4 w-4 text-gray-600" />}
                                  <CardTitle className="text-base">{item.title}</CardTitle>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  {item.sectionTitle}
                                </Badge>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div className="prose prose-sm max-w-none">
                              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                                {item.content.substring(0, 300)}
                                {item.content.length > 300 && '...'}
                              </div>
                              
                              {item.command && (
                                <div className="mt-4 bg-gray-900 text-gray-100 p-3 rounded font-mono text-sm">
                                  <div className="flex items-center justify-between">
                                    <code>{item.command}</code>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => item.command && copyToClipboard(item.command)}
                                      className="text-gray-300 hover:text-white"
                                    >
                                      <Copy className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                              
                              <div className="flex items-center space-x-2 mt-4">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedSection(item.sectionId);
                                    setSearchQuery('');
                                  }}
                                >
                                  View Full Topic
                                </Button>
                                {item.tags.map((tag: string) => (
                                  <Badge key={tag} variant="outline" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}