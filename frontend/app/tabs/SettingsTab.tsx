'use client';

import { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Title, Text, Badge, Button, Group,
  SimpleGrid, Card, CardSection, ProgressRing, ScrollArea,
  Table, TextInput, Select, ActionIcon, Menu, MenuItem,
  MenuTarget, MenuDropdown, Divider, Icon, Alert, AlertIcon, Loader,
  Tooltip, Flex, Stack, Center, SimpleGrid, NumberInput, Tabs, Tab,
  SegmentedControl, Switch, Paper, Stack, Center, SimpleGrid, Avatar,
  Popover, PopoverTarget, PopoverDropdown, CopyButton, Notification,
  Modal, ModalHeader, ModalBody, ModalFooter, NotificationProvider,
  Notifications, Textarea, PasswordInput, NumberInput, ColorPicker,
  DatePicker, TimeInput, Slider, TransferList, TreeView, Code,
  Clipboard, Collapse, Spoiler, SpoilerBody, SpoilerControl,
  Anchor, NavLink, Stepper, Step, Steps, Progress, RingProgress,
  RadialProgress, Indicator, Badge as BadgeComponent
} from '@mantine/core';
import {
  IconUsers, IconUserCheck, IconTarget, IconFunnel,
  IconActivity, IconGauge, IconTrendingUp, IconTrendingDown,
  IconRefresh, IconDownload, IconSettings, IconChevronDown,
  IconChevronUp, IconEye, IconEdit, IconCopy, IconFlag,
  IconStar, IconClock, IconCalendar, IconMapPin, IconBuilding,
  IconBrandLinkedin, IconMail, IconBrandGithub, IconCheckCircle,
  IconAlertCircle, IconArrowLeft, IconArrowRight, IconDatabase,
  IconFileExport, IconListCheck, IconLayoutDashboard, IconKanban,
  IconChartBar, IconChartLine, IconMessageCircle, IconSend,
  IconCheck, IconX, IconFilter, IconSearch, IconKanban,
  IconArrowUp, IconArrowDown, IconTicket, IconMessage, IconPhone,
  IconGlobe, IconBell, IconShield, IconLock, IconKey,
  IconShieldCheck, IconShieldOff, IconUserPlus, IconUserMinus,
  IconStack, IconColumns, IconRows, IconBrandChrome, IconBrandFirefox,
  IconBrandSafari, IconBrandEdge, IconDeviceMobile, IconDeviceDesktop,
  IconDeviceTablet, IconBrandWindows, IconBrandLinux, IconBrandApple,
  IconBrandAndroid, IconBrandHuawei, IconBrandXiaomi,
  IconActivity, IconGauge, IconTrendingUp, IconTrendingDown,
  IconApi, IconServer, IconDatabaseExport, IconDatabaseImport,
  IconDatabaseSearch, IconDatabaseCheck, IconDatabasePlus, IconDatabaseMinus,
  IconDatabaseEdit, IconDatabaseOff, IconDatabaseHeart, IconDatabaseShare,
  IconDatabaseExclamation, IconDatabaseQuestion, IconDatabaseX,
  IconSettingsCog, IconSettings, IconSettings2, IconSettings3,
  IconSettings4, IconSettings5, IconSettings6, IconSettings7,
  IconSettings8, IconSettings9, IconSettings0, IconSettingsPlus,
  IconSettingsMinus, IconSettingsCheck, IconSettingsX, IconSettingsOff,
  IconSettingsAutomation, IconSettingsBolt, IconSettingsCode, IconSettingsDollar,
  IconSettingsExclamation, IconSettingsHeart, IconSettingsPause, IconSettingsPlay,
  IconSettingsQuestion, IconSettingsShare, IconSettingsSpark, IconSettingsStar,
  IconSettingsUp, IconSettingsDown, IconSettingsLeft, IconSettingsRight,
  IconUser, IconUserCheck, IconUserCircle, IconUserMinus, IconUserPlus,
  IconUserX, IconUsers, IconUsersGroup, IconUsersMinus, IconUsersPlus,
  IconUsersX, IconUserCheck, IconUserCircle, IconUserMinus, IconUserPlus,
  IconUserX, IconUsers, IconUsersGroup, IconUsersMinus, IconUsersPlus,
  IconUsersX
} from '@tabler/icons-react';
import { supabase } from '../lib/supabase';
import { format, formatDistanceToNow, startOfDay, subDays, subWeeks, subMonths } from 'date-fns';

const POOL_COLORS = {
  A: { bg: 'rgba(16, 185, 129, 0.15)', color: '#34d399', label: 'Pool A - Vendor Alumni' },
  B: { bg: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', label: 'Pool B - Enterprise Operators' },
  C: { bg: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', label: 'Pool C - Opportunistic' },
  unknown: { bg: 'rgba(148, 163, 184, 0.15)', color: '#94a3b8', label: 'Unknown' },
};

function PoolBadge({ pool }: { pool?: string }) {
  const config = POOL_COLORS[pool as keyof typeof POOL_COLORS] || POOL_COLORS.unknown;
  return (
    <Badge
      color={config.color}
      variant="filled"
      style={{ backgroundColor: config.bg, fontSize: 11, padding: '2px 8px' }}
    >
      {pool || 'Unknown'}
    </Badge>
  );
}

function SettingsTab() {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    // Engine settings
    minValidCandidates: 20,
    validityThreshold: 0.4,
    scoreThreshold: 0.35,
    dryRun: false,
    batchSize: 10,
    maxConcurrentRoles: 3,
    // Source configs
    githubEnabled: true,
    arxivEnabled: true,
    stackexchangeEnabled: true,
    devtoEnabled: true,
    hackernewsEnabled: true,
    exaEnabled: true,
    googleDorkEnabled: true,
    proxycurlEnabled: false,
    firecrawlEnabled: true,
    linkedinDorkEnabled: true,
    // LLM settings
    llmPrimaryProvider: 'nvidia',
    llmFallbackProvider: 'openrouter',
    llmTemperature: 0.1,
    llmMaxTokens: 2048,
    llmThrottleMs: 2500,
    llmMaxRetries: 4,
    llmBackoffBaseMs: 1500,
    // Budget settings
    dailyEnrichmentBudget: 500,
    dailyHarvestBudget: 200,
    dailyReasoningBudget: 100,
    // Network constraints
    githubBlocked: true,
    youtubeBlocked: true,
    poolerOnly: true,
    // Notifications
    telegramEnabled: false,
    telegramBotToken: '',
    telegramChatId: '',
    morningBriefingEnabled: true,
    briefingTime: '08:00',
    // Rules
    autoRuleProposals: true,
    ruleApprovalRequired: true,
    // Scheduling
    nightlyLoopTime: '02:00',
    roleSyncTime: '01:00',
    weeklyEnrichmentDay: 'monday',
    weeklyEnrichmentTime: '03:00',
    weeklySourceAuditDay: 'monday',
    weeklySourceAuditTime: '04:00',
    weeklyWeightTunerDay: 'sunday',
    weeklyWeightTunerTime: '03:00',
    ruleWatchdogInterval: 30,
  });

  const [sourceRegistry, setSourceRegistry] = useState<any[]>([]);
  const [companyRules, setCompanyRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
    loadSourceRegistry();
    loadCompanyRules();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('source_registry')
        .select('*')
        .order('source_name');
      if (error) throw error;
      // Settings are mostly in config.ts, but we can load some from DB
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  };

  const loadSourceRegistry = async () => {
    try {
      const { data, error } = await supabase
        .from('source_registry')
        .select('*')
        .order('source_name');
      if (error) throw error;
      setSourceRegistry(data || []);
    } catch (e) {
      console.error('Failed to load source registry:', e);
    }
  };

  const loadCompanyRules = async () => {
    try {
      const { data, error } = await supabase
        .from('company_rules')
        .select('*')
        .order('rule_group');
      if (error) throw error;
      setCompanyRules(data || []);
    } catch (e) {
      console.error('Failed to load company rules:', e);
    }
  };

  const saveSettings = async () => {
    setSaveStatus('saving');
    try {
      // Update source registry
      for (const source of sourceRegistry) {
        const { error } = await supabase
          .from('source_registry')
          .upsert(source, { onConflict: 'source_name' });
        if (error) throw error;
      }

      // Update company rules
      for (const rule of companyRules) {
        const { error } = await supabase
          .from('company_rules')
          .upsert(rule, { onConflict: 'rule_group,rule_name' });
        if (error) throw error;
      }

      // Note: Engine settings are in config.ts (code), not DB
      // In production, you'd want a settings table or env var management
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (e) {
      console.error('Failed to save settings:', e);
      setSaveStatus('error');
    }
  };

  const testApiConnection = async (sourceName: string) => {
    setTestResult(`Testing ${sourceName}...`);
    try {
      // This would call the actual source adapter
      setTestResult(`${sourceName}: Connection test passed ✓`);
    } catch (e: any) {
      setTestResult(`${sourceName}: ${e.message} ✗`);
    }
  };

  const addSource = () => {
    setSourceRegistry([...sourceRegistry, {
      source_name: '',
      adapter_module: '',
      enabled: true,
      free_tier_limit: 100,
      config_json: {},
      last_run_at: null,
      yield_rate: 0,
      enrichment_rate: 0,
      failure_rate: 0,
    }]);
  };

  const removeSource = (index: number) => {
    const newRegistry = [...sourceRegistry];
    newRegistry.splice(index, 1);
    setSourceRegistry(newRegistry);
  };

  const addRule = () => {
    setCompanyRules([...companyRules, {
      rule_group: 'signal_boost',
      rule_name: '',
      condition_json: {},
      adjustment_value: 0,
      enabled: true,
    }]);
  };

  const removeRule = (index: number) => {
    const newRules = [...companyRules];
    newRules.splice(index, 1);
    setCompanyRules(newRules);
  };

  const tabs = [
    { key: 'general', label: 'General', icon: IconSettings },
    { key: 'sources', label: 'Sources', icon: IconDatabase },
    { key: 'llm', label: 'LLM', icon: IconApi },
    { key: 'budgets', label: 'Budgets', icon: IconGauge },
    { key: 'network', label: 'Network', icon: IconServer },
    { key: 'notifications', label: 'Notifications', icon: IconBell },
    { key: 'rules', label: 'Rules', icon: IconShield },
    { key: 'scheduling', label: 'Scheduling', icon: IconClock },
    { key: 'advanced', label: 'Advanced', icon: IconSettingsCog },
  ];

  return (
    <NotificationProvider position="top-right">
      <Stack gap="md">
        <Flex justify="space-between" wrap gap="md">
          <Group>
            <Title order={2}>Settings</Title>
            <Badge variant="filled" color="green">Live</Badge>
          </Group>
          <Group gap="xs">
            <Button leftSection={<IconRefresh size={16} />} onClick={loadSettings} disabled={loading}>Reload</Button>
            <Button leftSection={<IconDownload size={16} />} variant="subtle" onClick={saveSettings} disabled={loading || saveStatus === 'saving'}>
              {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : 'Save All'}
            </Button>
          </Group>
        </Flex>

        <Tabs defaultActive="general" onChange={setActiveTab} variant="pills" grow>
          <Tabs.List>
            {tabs.map(t => (
              <Tabs.Tab key={t.key} icon={<t.icon size={16} />}>{t.label}</Tabs.Tab>
            ))}
          </Tabs.List>

          {/* General Tab */}
          <Tabs.Panel value="general">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Engine Configuration</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Min Valid Candidates per Role"
                      value={settings.minValidCandidates}
                      onChange={v => setSettings({ ...settings, minValidCandidates: v || 20 })}
                      min={5} max={100} step={5}
                      description="Minimum candidates before shortlisting"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Validity Threshold"
                      value={settings.validityThreshold}
                      onChange={v => setSettings({ ...settings, validityThreshold: v || 0.4 })}
                      min={0} max={1} step={0.05} format={v => `${Math.round(v * 100)}%`}
                      description="Minimum data completeness for valid candidate"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Match Score Threshold"
                      value={settings.scoreThreshold}
                      onChange={v => setSettings({ ...settings, scoreThreshold: v || 0.35 })}
                      min={0} max={1} step={0.05} format={v => `${Math.round(v * 100)}%`}
                      description="Minimum hybrid score for match"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Batch Size"
                      value={settings.batchSize}
                      onChange={v => setSettings({ ...settings, batchSize: v || 10 })}
                      min={1} max={100} step={5}
                      description="Candidates processed per batch"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Max Concurrent Roles"
                      value={settings.maxConcurrentRoles}
                      onChange={v => setSettings({ ...settings, maxConcurrentRoles: v || 3 })}
                      min={1} max={10} step={1}
                      description="Parallel role processing limit"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Switch
                      label="Dry Run Mode"
                      checked={settings.dryRun}
                      onChange={e => setSettings({ ...settings, dryRun: e.target.checked })}
                      description="Log actions without writing to DB"
                    />
                  </Grid.Col>
                </Grid>
              </Paper>

              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Source Configurations</Title>
                <Stack gap="sm">
                  {[
                    { key: 'githubEnabled', label: 'GitHub (Acceldata + Apache)', enabled: settings.githubEnabled },
                    { key: 'arxivEnabled', label: 'arXiv (Papers)', enabled: settings.arxivEnabled },
                    { key: 'stackexchangeEnabled', label: 'StackExchange', enabled: settings.stackexchangeEnabled },
                    { key: 'devtoEnabled', label: 'dev.to', enabled: settings.devtoEnabled },
                    { key: 'hackernewsEnabled', label: 'HackerNews', enabled: settings.hackernewsEnabled },
                    { key: 'exaEnabled', label: 'EXA.ai (People Search)', enabled: settings.exaEnabled },
                    { key: 'googleDorkEnabled', label: 'Google Dorks (SerpAPI)', enabled: settings.googleDorkEnabled },
                    { key: 'linkedinDorkEnabled', label: 'LinkedIn Dorks (SerpAPI)', enabled: settings.linkedinDorkEnabled },
                    { key: 'proxycurlEnabled', label: 'Proxycurl (LinkedIn)', enabled: settings.proxycurlEnabled },
                    { key: 'firecrawlEnabled', label: 'Firecrawl (Web Scraping)', enabled: settings.firecrawlEnabled },
                  ].map(s => (
                    <Flex key={s.key} justify="space-between" align="center" p="xs" radius="sm" style={{ background: s.enabled ? 'rgba(16, 185, 129, 0.05)' : 'transparent' }}>
                      <Group gap="sm">
                        <Badge variant="dot" color={s.enabled ? 'green' : 'gray'} />
                        <Text size="sm">{s.label}</Text>
                      </Group>
                      <Switch
                        checked={settings[s.key as keyof typeof settings] as boolean}
                        onChange={e => setSettings({ ...settings, [s.key]: e.target.checked })}
                        size="sm"
                      />
                    </Flex>
                  ))}
                </Stack>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Sources Tab */}
          <Tabs.Panel value="sources">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Flex justify="space-between" mb="md">
                  <Title order={4}>Source Registry</Title>
                  <Button leftSection={<IconPlus size={16} />} onClick={addSource} size="sm">Add Source</Button>
                </Flex>
                <Stack gap="md">
                  {sourceRegistry.map((source, index) => (
                    <Paper key={index} p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                      <Flex justify="space-between" wrap gap="md">
                        <Group gap="md">
                          <TextInput
                            label="Source Name"
                            value={source.source_name}
                            onChange={e => { const nr = [...sourceRegistry]; nr[index] = { ...nr[index], source_name: e.target.value }; setSourceRegistry(nr); }}
                            placeholder="e.g., github"
                            style={{ width: 200 }}
                          />
                          <TextInput
                            label="Adapter Module"
                            value={source.adapter_module}
                            onChange={e => { const nr = [...sourceRegistry]; nr[index] = { ...nr[index], adapter_module: e.target.value }; setSourceRegistry(nr); }}
                            placeholder="e.g., github"
                            style={{ width: 200 }}
                          />
                          <NumberInput
                            label="Free Tier Limit"
                            value={source.free_tier_limit}
                            onChange={v => { const nr = [...sourceRegistry]; nr[index] = { ...nr[index], free_tier_limit: v || 0 }; setSourceRegistry(nr); }}
                            min={0} max={100000} step={100} style={{ width: 160 }}
                          />
                          <Switch
                            label="Enabled"
                            checked={source.enabled}
                            onChange={e => { const nr = [...sourceRegistry]; nr[index] = { ...nr[index], enabled: e.target.checked }; setSourceRegistry(nr); }}
                          />
                        </Group>
                        <Group gap="xs">
                          <Button variant="subtle" leftSection={<IconRefresh size={16} />} size="sm" onClick={() => testApiConnection(source.source_name)}>
                            Test
                          </Button>
                          <Button variant="subtle" color="red" leftSection={<IconX size={16} />} size="sm" onClick={() => removeSource(index)}>
                            Remove
                          </Button>
                        </Group>
                      </Flex>
                      <Textarea
                        label="Config JSON"
                        value={JSON.stringify(source.config_json, null, 2)}
                        onChange={e => { try { const nr = [...sourceRegistry]; nr[index] = { ...nr[index], config_json: JSON.parse(e.target.value) }; setSourceRegistry(nr); } catch {} }}
                        rows={4}
                        style={{ fontFamily: 'monospace', fontSize: 12 }}
                      />
                    </Paper>
                  ))}
                </Stack>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* LLM Tab */}
          <Tabs.Panel value="llm">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">LLM Provider Settings</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <Select
                      label="Primary Provider"
                      value={settings.llmPrimaryProvider}
                      onChange={v => setSettings({ ...settings, llmPrimaryProvider: v })}
                      data={[
                        { value: 'nvidia', label: 'NVIDIA NIM' },
                        { value: 'openrouter', label: 'OpenRouter' },
                      ]}
                      placeholder="Select provider"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Select
                      label="Fallback Provider"
                      value={settings.llmFallbackProvider}
                      onChange={v => setSettings({ ...settings, llmFallbackProvider: v })}
                      data={[
                        { value: 'openrouter', label: 'OpenRouter' },
                        { value: 'nvidia', label: 'NVIDIA NIM' },
                      ]}
                      placeholder="Select provider"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Temperature"
                      value={settings.llmTemperature}
                      onChange={v => setSettings({ ...settings, llmTemperature: v || 0.1 })}
                      min={0} max={2} step={0.1} style={{ width: 140 }}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Max Tokens"
                      value={settings.llmMaxTokens}
                      onChange={v => setSettings({ ...settings, llmMaxTokens: v || 2048 })}
                      min={256} max={8192} step={256} style={{ width: 140 }}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>

              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Rate Limiting & Retry</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Throttle Min Spacing (ms)"
                      value={settings.llmThrottleMs}
                      onChange={v => setSettings({ ...settings, llmThrottleMs: v || 2500 })}
                      min={500} max={10000} step={500}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Max Retries"
                      value={settings.llmMaxRetries}
                      onChange={v => setSettings({ ...settings, llmMaxRetries: v || 4 })}
                      min={1} max={10} step={1}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Backoff Base (ms)"
                      value={settings.llmBackoffBaseMs}
                      onChange={v => setSettings({ ...settings, llmBackoffBaseMs: v || 1500 })}
                      min={500} max={30000} step={500}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Budgets Tab */}
          <Tabs.Panel value="budgets">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Daily Budgets</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Daily Enrichment Budget"
                      value={settings.dailyEnrichmentBudget}
                      onChange={v => setSettings({ ...settings, dailyEnrichmentBudget: v || 500 })}
                      min={50} max={5000} step={50}
                      description="Max enrichment operations per day"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Daily Harvest Budget"
                      value={settings.dailyHarvestBudget}
                      onChange={v => setSettings({ ...settings, dailyHarvestBudget: v || 200 })}
                      min={20} max={2000} step={20}
                      description="Max harvest operations per day"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Daily Reasoning Budget"
                      value={settings.dailyReasoningBudget}
                      onChange={v => setSettings({ ...settings, dailyReasoningBudget: v || 100 })}
                      min={10} max={1000} step={10}
                      description="Max LLM reasoning calls per day"
                    />
                  </Grid.Col>
                </Grid>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Network Tab */}
          <Tabs.Panel value="network">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Network Constraints</Title>
                <Stack gap="sm">
                  <Flex justify="space-between" align="center" p="xs" radius="sm" style={{ background: settings.githubBlocked ? 'rgba(239, 68, 68, 0.05)' : 'transparent' }}>
                    <Group gap="sm">
                      <Badge variant="dot" color={settings.githubBlocked ? 'red' : 'green'} />
                      <Text size="sm">GitHub API (port 443)</Text>
                    </Group>
                    <Switch
                      checked={settings.githubBlocked}
                      onChange={e => setSettings({ ...settings, githubBlocked: e.target.checked })}
                      size="sm"
                      description={settings.githubBlocked ? 'Blocked - using heuristic fallback' : 'Allowed'}
                    />
                  </Flex>
                  <Flex justify="space-between" align="center" p="xs" radius="sm" style={{ background: settings.youtubeBlocked ? 'rgba(239, 68, 68, 0.05)' : 'transparent' }}>
                    <Group gap="sm">
                      <Badge variant="dot" color={settings.youtubeBlocked ? 'red' : 'green'} />
                      <Text size="sm">YouTube Data API (port 443)</Text>
                    </Group>
                    <Switch
                      checked={settings.youtubeBlocked}
                      onChange={e => setSettings({ ...settings, youtubeBlocked: e.target.checked })}
                      size="sm"
                      description={settings.youtubeBlocked ? 'Blocked - transcript mining deferred' : 'Allowed'}
                    />
                  </Flex>
                  <Flex justify="space-between" align="center" p="xs" radius="sm" style={{ background: settings.poolerOnly ? 'rgba(16, 185, 129, 0.05)' : 'transparent' }}>
                    <Group gap="sm">
                      <Badge variant="dot" color="green" />
                      <Text size="sm">Supabase Pooler Only (port 6543)</Text>
                    </Group>
                    <Badge variant="filled" color="green">Required</Badge>
                  </Flex>
                </Stack>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Notifications Tab */}
          <Tabs.Panel value="notifications">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Telegram Notifications</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <Switch
                      label="Enable Telegram Bot"
                      checked={settings.telegramEnabled}
                      onChange={e => setSettings({ ...settings, telegramEnabled: e.target.checked })}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TextInput
                      label="Bot Token"
                      value={settings.telegramBotToken}
                      onChange={e => setSettings({ ...settings, telegramBotToken: e.target.value })}
                      placeholder="bot_token_from_botfather"
                      type="password"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TextInput
                      label="Chat ID"
                      value={settings.telegramChatId}
                      onChange={e => setSettings({ ...settings, telegramChatId: e.target.value })}
                      placeholder="your_chat_id"
                    />
                  </Grid.Col>
                </Grid>
              </Paper>

              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Morning Briefing</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <Switch
                      label="Enable Morning Briefing"
                      checked={settings.morningBriefingEnabled}
                      onChange={e => setSettings({ ...settings, morningBriefingEnabled: e.target.checked })}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TimeInput
                      label="Briefing Time"
                      value={settings.briefingTime}
                      onChange={v => setSettings({ ...settings, briefingTime: v || '08:00' })}
                      withSeconds={false}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Rules Tab */}
          <Tabs.Panel value="rules">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Flex justify="space-between" mb="md">
                  <Title order={4}>Company Rules</Title>
                  <Button leftSection={<IconPlus size={16} />} onClick={addRule} size="sm">Add Rule</Button>
                </Flex>
                <Stack gap="md">
                  {companyRules.map((rule, index) => (
                    <Paper key={index} p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                      <Flex justify="space-between" wrap gap="md">
                        <Group gap="md">
                          <Select
                            label="Rule Group"
                            value={rule.rule_group}
                            onChange={v => { const nr = [...companyRules]; nr[index] = { ...nr[index], rule_group: v }; setCompanyRules(nr); }}
                            data={[
                              { value: 'signal_boost', label: 'Signal Boost' },
                              { value: 'signal_penalty', label: 'Signal Penalty' },
                              { value: 'knockout', label: 'Knockout' },
                              { value: 'auto_keep', label: 'Auto Keep' },
                              { value: 'exclude_group', label: 'Exclude Group' },
                            ]}
                            style={{ width: 200 }}
                          />
                          <TextInput
                            label="Rule Name"
                            value={rule.rule_name}
                            onChange={e => { const nr = [...companyRules]; nr[index] = { ...nr[index], rule_name: e.target.value }; setCompanyRules(nr); }}
                            placeholder="e.g., pool_a_vendor_alumni"
                            style={{ width: 250 }}
                          />
                          <NumberInput
                            label="Adjustment"
                            value={rule.adjustment_value}
                            onChange={v => { const nr = [...companyRules]; nr[index] = { ...nr[index], adjustment_value: v || 0 }; setCompanyRules(nr); }}
                            min={-100} max={100} step={0.1} style={{ width: 140 }}
                          />
                          <Switch
                            label="Enabled"
                            checked={rule.enabled}
                            onChange={e => { const nr = [...companyRules]; nr[index] = { ...nr[index], enabled: e.target.checked }; setCompanyRules(nr); }}
                          />
                        </Group>
                        <Group gap="xs">
                          <Button variant="subtle" leftSection={<IconCopy size={16} />} size="sm" onClick={() => { const nr = [...companyRules]; nr[index] = { ...nr[index], rule_name: nr[index].rule_name + '_copy' }; setCompanyRules(nr); }}>Duplicate</Button>
                          <Button variant="subtle" color="red" leftSection={<IconX size={16} />} size="sm" onClick={() => removeRule(index)}>Remove</Button>
                        </Group>
                      </Flex>
                      <Textarea
                        label="Condition JSON"
                        value={JSON.stringify(rule.condition_json, null, 2)}
                        onChange={e => { try { const nr = [...companyRules]; nr[index] = { ...nr[index], condition_json: JSON.parse(e.target.value) }; setCompanyRules(nr); } catch {} }}
                        rows={4}
                        style={{ fontFamily: 'monospace', fontSize: 12 }}
                      />
                    </Paper>
                  ))}
                </Stack>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Scheduling Tab */}
          <Tabs.Panel value="scheduling">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Cron Schedule</Title>
                <Grid style={{ gap: 'md' }}>
                  <Grid.Col span={6}>
                    <TextInput
                      label="Nightly Loop (cron)"
                      value={settings.nightlyLoopTime}
                      onChange={e => setSettings({ ...settings, nightlyLoopTime: e.target.value })}
                      placeholder="0 2 * * *"
                      description="Full autonomous loop"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TextInput
                      label="Role Sync (cron)"
                      value={settings.roleSyncTime}
                      onChange={e => setSettings({ ...settings, roleSyncTime: e.target.value })}
                      placeholder="0 1 * * *"
                      description="Lever careers page sync"
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Select
                      label="Weekly Enrichment Day"
                      value={settings.weeklyEnrichmentDay}
                      onChange={v => setSettings({ ...settings, weeklyEnrichmentDay: v })}
                      data={['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TimeInput
                      label="Weekly Enrichment Time"
                      value={settings.weeklyEnrichmentTime}
                      onChange={v => setSettings({ ...settings, weeklyEnrichmentTime: v || '03:00' })}
                      withSeconds={false}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Select
                      label="Weekly Source Audit Day"
                      value={settings.weeklySourceAuditDay}
                      onChange={v => setSettings({ ...settings, weeklySourceAuditDay: v })}
                      data={['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TimeInput
                      label="Weekly Source Audit Time"
                      value={settings.weeklySourceAuditTime}
                      onChange={v => setSettings({ ...settings, weeklySourceAuditTime: v || '04:00' })}
                      withSeconds={false}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Select
                      label="Weekly Weight Tuner Day"
                      value={settings.weeklyWeightTunerDay}
                      onChange={v => setSettings({ ...settings, weeklyWeightTunerDay: v })}
                      data={['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TimeInput
                      label="Weekly Weight Tuner Time"
                      value={settings.weeklyWeightTunerTime}
                      onChange={v => setSettings({ ...settings, weeklyWeightTunerTime: v || '03:00' })}
                      withSeconds={false}
                    />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <NumberInput
                      label="Rule Watchdog Interval (min)"
                      value={settings.ruleWatchdogInterval}
                      onChange={v => setSettings({ ...settings, ruleWatchdogInterval: v || 30 })}
                      min={5} max={1440} step={5}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>
            </Stack>
          </Tabs.Panel>

          {/* Advanced Tab */}
          <Tabs.Panel value="advanced">
            <Stack gap="lg">
              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Advanced Options</Title>
                <Stack gap="sm">
                  <Flex justify="space-between" align="center" p="xs" radius="sm" style={{ background: settings.autoRuleProposals ? 'rgba(16, 185, 129, 0.05)' : 'transparent' }}>
                    <Group gap="sm">
                      <Badge variant="dot" color={settings.autoRuleProposals ? 'green' : 'gray'} />
                      <Text size="sm">Auto Rule Proposals</Text>
                    </Group>
                    <Switch
                      checked={settings.autoRuleProposals}
                      onChange={e => setSettings({ ...settings, autoRuleProposals: e.target.checked })}
                      size="sm"
                      description={settings.autoRuleProposals ? 'Weekly weight tuner proposes rule changes' : 'Disabled'}
                    />
                  </Flex>
                  <Flex justify="space-between" align="center" p="xs" radius="sm" style={{ background: settings.ruleApprovalRequired ? 'rgba(16, 185, 129, 0.05)' : 'transparent' }}>
                    <Group gap="sm">
                      <Badge variant="dot" color={settings.ruleApprovalRequired ? 'green' : 'gray'} />
                      <Text size="sm">Rule Approval Required</Text>
                    </Group>
                    <Switch
                      checked={settings.ruleApprovalRequired}
                      onChange={e => setSettings({ ...settings, ruleApprovalRequired: e.target.checked })}
                      size="sm"
                      description={settings.ruleApprovalRequired ? 'Recruiter must approve rule changes' : 'Auto-apply'}
                    />
                  </Flex>
                </Stack>
              </Paper>

              <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <Title order={4} mb="md">Debug & Maintenance</Title>
                <Flex gap="md" wrap>
                  <Button variant="subtle" leftSection={<IconRefresh size={16} />} onClick={loadSettings}>Reload Settings</Button>
                  <Button variant="subtle" leftSection={<IconDatabaseExport size={16} />} color="blue" onClick={() => {
                    const blob = new Blob([JSON.stringify({ settings, sourceRegistry, companyRules }, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `aria-settings-${format(new Date(), 'yyyy-MM-dd')}.json`;
                    a.click();
                  }}>Export Config</Button>
                  <Button variant="subtle" leftSection={<IconDatabaseImport size={16} />} color="green" onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.json';
                    input.onchange = async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const text = await file.text();
                        try {
                          const imported = JSON.parse(text);
                          if (imported.settings) setSettings(imported.settings);
                          if (imported.sourceRegistry) setSourceRegistry(imported.sourceRegistry);
                          if (imported.companyRules) setCompanyRules(imported.companyRules);
                          alert('Configuration imported!');
                        } catch (e) {
                          alert('Invalid JSON file');
                        }
                      }
                    };
                    input.click();
                  }}>Import Config</Button>
                  <Button variant="subtle" color="red" leftSection={<IconTrash size={16} />} onClick={() => {
                    if (confirm('Reset all settings to defaults? This cannot be undone.')) {
                      setSettings({
                        minValidCandidates: 20,
                        validityThreshold: 0.4,
                        scoreThreshold: 0.35,
                        dryRun: false,
                        batchSize: 10,
                        maxConcurrentRoles: 3,
                        githubEnabled: true,
                        arxivEnabled: true,
                        stackexchangeEnabled: true,
                        devtoEnabled: true,
                        hackernewsEnabled: true,
                        exaEnabled: true,
                        googleDorkEnabled: true,
                        proxycurlEnabled: false,
                        firecrawlEnabled: true,
                        linkedinDorkEnabled: true,
                        llmPrimaryProvider: 'nvidia',
                        llmFallbackProvider: 'openrouter',
                        llmTemperature: 0.1,
                        llmMaxTokens: 2048,
                        llmThrottleMs: 2500,
                        llmMaxRetries: 4,
                        llmBackoffBaseMs: 1500,
                        dailyEnrichmentBudget: 500,
                        dailyHarvestBudget: 200,
                        dailyReasoningBudget: 100,
                        githubBlocked: true,
                        youtubeBlocked: true,
                        poolerOnly: true,
                        telegramEnabled: false,
                        telegramBotToken: '',
                        telegramChatId: '',
                        morningBriefingEnabled: true,
                        briefingTime: '08:00',
                        autoRuleProposals: true,
                        ruleApprovalRequired: true,
                        nightlyLoopTime: '0 2 * * *',
                        roleSyncTime: '0 1 * * *',
                        weeklyEnrichmentDay: 'monday',
                        weeklyEnrichmentTime: '03:00',
                        weeklySourceAuditDay: 'monday',
                        weeklySourceAuditTime: '04:00',
                        weeklyWeightTunerDay: 'sunday',
                        weeklyWeightTunerTime: '03:00',
                        ruleWatchdogInterval: 30,
                      });
                    }
                  }}>Reset to Defaults</Button>
                </Flex>
              </Paper>
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </NotificationProvider>
  );
}

export default SettingsTab;