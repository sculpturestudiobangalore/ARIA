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
  Modal, ModalHeader, ModalBody, ModalFooter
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
  IconBrandAndroid, IconBrandHuawei, IconBrandXiaomi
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

function KPICard({ title, value, change, icon: IconComponent, color = 'emerald' }: {
  title: string; value: string | number; change?: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }>; color?: string;
}) {
  return (
    <Paper radius="md" withBorder p="md" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
      <Flex justify="space-between" align="flex-start">
        <Box>
          <Text size="xs" color="dimmed" weight={500}>{title}</Text>
          <Text mt={4} size="xl" weight={700}>{value}</Text>
          {change && (
            <Text mt={2} size="xs" color={change.startsWith('+') ? 'green' : 'red'} weight={500}>
              {change}
            </Text>
          )}
        </Box>
        <Box style={{ background: `rgba(16, 185, 129, 0.1)`, padding: 12, borderRadius: 12 }}>
          <IconComponent size={24} color={color} strokeWidth={2} />
        </Box>
      </Flex>
    </Paper>
  );
}

function PipelineFunnel({ stages }: { stages: { name: string; count: number; color: string }[] }) {
  const maxCount = Math.max(...stages.map(s => s.count), 1);
  return (
    <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
      <Title order={4} mb="md">Pipeline Funnel</Title>
      <Stack gap="xs">
        {stages.map((stage, i) => (
          <Flex key={stage.name} align="center" gap="sm" style={{ width: '100%' }}>
            <Box style={{ width: 100, textAlign: 'right', fontSize: 13, color: 'var(--text-secondary)' }}>
              {stage.name}
            </Box>
            <Box style={{ flex: 1, height: 28, position: 'relative' }}>
              <div style={{
                width: `${(stage.count / Math.max(...stages.map(s => s.count), 1)) * 100}%`,
                height: '100%',
                background: stage.color,
                borderRadius: '4px 0 0 4px',
                transition: 'width 0.3s ease',
              }} />
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                paddingLeft: 12, fontSize: 12, fontWeight: 600, color: 'white', textShadow: '0 1px 2px rgba(0,0,0,0.3)'
              }}>
                {stage.count}
              </div>
            </Box>
          </Flex>
        ))}
      </Stack>
    </Paper>
  );
}

function RecentActivity({ activities }: { activities: { type: string; candidate: string; pool: string; time: string; action: string }[] }) {
  return (
    <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
      <Title order={4} mb="md">Recent Activity</Title>
      <Stack gap="xs">
        {activities.length === 0 ? (
          <Text size="sm" color="dimmed" ta="center" py="lg">No recent activity</Text>
        ) : (
          activities.map((a, i) => (
            <Flex key={i} justify="space-between" align="center" p="xs" radius="sm" style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(148, 163, 184, 0.05)' }}>
              <Group gap="sm">
                <Badge variant="dot" color={a.pool === 'A' ? 'green' : a.pool === 'B' ? 'blue' : 'yellow'} size="sm" />
                <Text size="sm" weight={500}>{a.candidate}</Text>
                <Text size="xs" color="dimmed">{a.action}</Text>
              </Group>
              <Group gap="xs">
                <PoolBadge pool={a.pool} />
                <Text size="xs" color="dimmed">{a.time}</Text>
              </Group>
            </Flex>
          ))
        )}
      </Stack>
    </Paper>
  );
}

function PoolDistributionChart({ data }: { data: { pool: string; count: number; color: string }[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  return (
    <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
      <Title order={4} mb="md">Pool Distribution</Title>
      <Stack gap="md">
        {data.map((d, i) => (
          <Flex key={d.pool} justify="space-between" align="center" gap="sm">
            <Group gap="sm">
              <Badge variant="dot" color={d.pool === 'A' ? 'green' : d.pool === 'B' ? 'blue' : 'yellow'} size="sm" />
              <Text size="sm" weight={500}>{d.pool === 'A' ? 'Pool A' : d.pool === 'B' ? 'Pool B' : d.pool === 'C' ? 'Pool C' : 'Unknown'}</Text>
            </Group>
            <Group gap="sm" style={{ flex: 1 }}>
              <div style={{ flex: 1, height: 8, background: 'rgba(148, 163, 184, 0.2)', borderRadius: 4 }}>
                <div style={{
                  width: `${total > 0 ? (d.count / total) * 100 : 0}%`,
                  height: '100%',
                  background: d.color,
                  borderRadius: 4,
                  transition: 'width 0.3s ease',
                }} />
              </div>
              <Text size="sm" weight={600} style={{ minWidth: 50, textAlign: 'right' }}>{d.count}</Text>
              <Text size="xs" color="dimmed" style={{ minWidth: 45, textAlign: 'right' }}>
                {total > 0 ? Math.round((d.count / total) * 100) : 0}%
              </Text>
            </Group>
          </Flex>
        ))}
        <Divider my="sm" />
        <Flex justify="space-between">
          <Text size="sm" color="dimmed">Total Candidates</Text>
          <Text weight={600}>{data.reduce((sum, d) => sum + d.count, 0)}</Text>
        </Flex>
      </Stack>
    </Paper>
  );
}

function SourcePerformanceTable({ sources }: { sources: { name: string; candidates: number; enriched: number; successRate: number; avgTime: string }[] }) {
  return (
    <Paper p="md" radius="md" withBorder style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
      <Title order={4} mb="md">Source Performance</Title>
      <ScrollArea type="auto" style={{ maxHeight: 400 }}>
        <Table>
          <thead>
            <tr>
              <th>Source</th>
              <th>Candidates</th>
              <th>Enriched</th>
              <th>Success Rate</th>
              <th>Avg Time</th>
            </tr>
          </thead>
          <tbody>
            {sources.map(s => (
              <tr key={s.name}>
                <td>
                  <Group gap="xs">
                    <Badge variant="dot" color={s.successRate > 50 ? 'green' : s.successRate > 20 ? 'yellow' : 'red'} size="xs" />
                    <Text weight={500} size="sm">{s.name}</Text>
                  </Group>
                </td>
                <td>{s.candidates}</td>
                <td>{s.enriched}</td>
                <td>
                  <Badge
                    variant={s.successRate > 50 ? 'filled' : s.successRate > 20 ? 'light' : 'subtle'}
                    color={s.successRate > 50 ? 'green' : s.successRate > 20 ? 'yellow' : 'red'}
                  >
                    {s.successRate}%
                  </Badge>
                </td>
                <td>{s.avgTime}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </ScrollArea>
    </Paper>
  );
}

function PipelineTab() {
  const [stats, setStats] = useState({
    totalCandidates: 0,
    enrichedCount: 0,
    matchedCount: 0,
    outreachReady: 0,
    poolDistribution: { A: 0, B: 0, C: 0, unknown: 0 },
    matchRuns: [],
    sourcePerformance: [],
    recentActivity: [],
    pipeline: [],
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d');

  useEffect(() => {
    fetchStats();
  }, [timeRange]);

  const fetchStats = async () => {
    try {
      setLoading(true);

      // Fetch candidates
      const { data: candidates, error: cError } = await supabase
        .from('candidates')
        .select('id, pool, enrichment_status, score, created_at, source_url, headline')
        .order('created_at', { ascending: false });

      if (cError) throw cError;

      const poolDist: Record<string, number> = { A: 0, B: 0, C: 0, unknown: 0 };
      let enriched = 0;
      let matched = 0;

      candidates?.forEach(c => {
        if (c.pool) poolDist[c.pool] = (poolDist[c.pool] || 0) + 1;
        if (c.enrichment_status === 'complete') enriched++;
        if (c.score && c.score > 0.35) matched++;
      });

      // Fetch match runs
      const { data: runs } = await supabase
        .from('match_runs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch outreach strategies
      const { data: outreach } = await supabase
        .from('outreach_strategies')
        .select('*, candidates!inner(name)')
        .order('created_at', { ascending: false })
        .limit(20);

      // Fetch source registry stats
      const { data: sources } = await supabase
        .from('source_registry')
        .select('source_name, yield_rate, enrichment_rate, failure_rate, last_run_at')
        .eq('enabled', true);

      // Build activity feed
      const activities = outreach?.slice(0, 10).map(o => ({
        candidate: o.candidates?.name || 'Unknown',
        action: 'Outreach drafted',
        pool: 'A', // Would need to fetch from candidate
        time: formatDistanceToNow(new Date(o.created_at), { addSuffix: true }),
      })) || [];

      // Pipeline stages
      const pipelineStages = [
        { name: 'Sourced', count: candidates?.length || 0, color: '#64748b' },
        { name: 'Enriched', count: enriched, color: '#3b82f6' },
        { name: 'Matched', count: matched, color: '#8b5cf6' },
        { name: 'Outreach Ready', count: outreach?.filter(o => o.pitch).length || 0, color: '#f59e0b' },
        { name: 'Contacted', count: 0, color: '#ef4444' },
        { name: 'Replied', count: 0, color: '#10b981' },
        { name: 'Placed', count: 0, color: '#059669' },
      ];

      // Source performance
      const sourcePerf = sources?.map(s => ({
        name: s.source_name,
        candidates: Math.round(s.yield_rate * 100) || 0,
        enriched: Math.round(s.enrichment_rate * 100) || 0,
        successRate: s.yield_rate * 100 || 0,
        avgTime: s.last_run_at ? formatDistanceToNow(new Date(s.last_run_at), { addSuffix: true }) : 'Never',
      })) || [];

      setStats({
        totalCandidates: candidates?.length || 0,
        enrichedCount: enriched,
        matchedCount: matched,
        outreachReady: outreach?.filter(o => o.pitch).length || 0,
        poolDistribution: poolDist,
        matchRuns: runs || [],
        sourcePerformance: sourcePerf,
        recentActivity: activities,
        pipeline: pipelineStages,
      });
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    } finally {
      setLoading(false);
    }
  };

  const poolDist = [
    { pool: 'A', count: stats.poolDistribution.A, color: '#10b981' },
    { pool: 'B', count: stats.poolDistribution.B, color: '#3b82f6' },
    { pool: 'C', count: stats.poolDistribution.C, color: '#f59e0b' },
    { pool: 'Unknown', count: stats.poolDistribution.unknown, color: '#94a3b8' },
  ];

  return (
    <Stack gap="md">
      <Flex justify="space-between" wrap gap="md">
        <Group>
          <Title order={2}>Pipeline</Title>
          <Badge variant="filled" color="green">Live</Badge>
        </Group>
        <Group gap="xs">
          <Select
            data={[
              { value: '7d', label: 'Last 7 Days' },
              { value: '30d', label: 'Last 30 Days' },
              { value: '90d', label: 'Last 90 Days' },
            ]}
            value={timeRange}
            onChange={setTimeRange}
            style={{ width: 180 }}
            placeholder="Time range"
          />
          <Button leftSection={<IconRefresh size={16} />} onClick={fetchStats}>Refresh</Button>
        </Group>
      </Flex>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} gap="md">
        <KPICard
          title="Total Sourced"
          value={stats.totalCandidates}
          icon={IconUsers}
          change={`${stats.enrichedCount} enriched`}
        />
        <KPICard
          title="Enriched"
          value={stats.enrichedCount}
          icon={IconUserCheck}
          color="blue"
          change={stats.totalCandidates > 0 ? `+${Math.round((stats.enrichedCount / stats.totalCandidates) * 100)}% of total` : undefined}
        />
        <KPICard
          title="Matched"
          value={stats.matchedCount}
          icon={IconTarget}
          color="violet"
          change={stats.totalCandidates > 0 ? `+${Math.round((stats.matchedCount / stats.totalCandidates) * 100)}% match rate` : undefined}
        />
        <KPICard
          title="Outreach Ready"
          value={stats.outreachReady}
          icon={IconMessageCircle}
          color="orange"
          change="Ready for outreach"
        />
      </SimpleGrid>

      <Grid style={{ gap: 'md' }}>
        <Grid.Col span={8}>
          <PipelineFunnel stages={stats.pipeline} />
        </Grid.Col>
        <Grid.Col span={4}>
          <PoolDistributionChart data={[
            { pool: 'A', count: stats.poolDistribution.A, color: '#10b981' },
            { pool: 'B', count: stats.poolDistribution.B, color: '#3b82f6' },
            { pool: 'C', count: stats.poolDistribution.C, color: '#f59e0b' },
            { pool: 'Unknown', count: stats.poolDistribution.unknown, color: '#94a3b8' },
          ]} />
        </Grid.Col>
        <Grid.Col span={6}>
          <RecentActivity activities={stats.recentActivity} />
        </Grid.Col>
        <Grid.Col span={6}>
          <SourcePerformanceTable sources={stats.sourcePerformance} />
        </Grid.Col>
      </Grid>

      <Flex justify="center" mt="md">
        <Button leftSection={<IconRefresh size={16} />} onClick={fetchStats}>
          Refresh Pipeline
        </Button>
      </Flex>
    </Stack>
  );
}

export default PipelineTab;