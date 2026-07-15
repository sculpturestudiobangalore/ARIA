'use client';

import { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Title, Text, Badge, Button, Group,
  SimpleGrid, Card, CardSection, ProgressRing, ScrollArea,
  Table, TextInput, Select, ActionIcon, Menu, MenuItem,
  MenuTarget, MenuDropdown, Divider, Icon, Alert, AlertIcon, Loader,
  Tooltip, Flex, Stack, Center, SimpleGrid, NumberInput, Tabs, Tab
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
  IconActivity, IconGauge, IconTrendingUp, IconTrendingDown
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

function OverviewTab() {
  const [stats, setStats] = useState({
    totalCandidates: 0,
    enriched: 0,
    matched: 0,
    outreachReady: 0,
    poolDistribution: { A: 0, B: 0, C: 0, unknown: 0 },
  });
  const [pipelineStages, setPipelineStages] = useState<{ name: string; count: number; color: string }[]>([]);
  const [recentActivity, setRecentActivity] = useState<{ type: string; candidate: string; pool: string; time: string; action: string }[]>([]);
  const [sourcePerf, setSourcePerf] = useState<{ name: string; candidates: number; enriched: number; successRate: number; avgTime: string }[]>([]);
  const [poolDist, setPoolDist] = useState<{ pool: string; count: number; color: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch total candidates
      const { count: totalCount } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true });

      // Fetch enriched count
      const { count: enrichedCount } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true })
        .neq('enrichment_status', 'pending');

      // Fetch pool distribution
      const { data: poolData } = await supabase
        .from('candidates')
        .select('pool');

      // Fetch pipeline stages
      const { data: stageData } = await supabase
        .from('candidates')
        .select('enrichment_status, score');

      // Build pool distribution
      const dist = { A: 0, B: 0, C: 0, unknown: 0 };
      poolData?.forEach(c => {
        const p = c.pool || 'unknown';
        if (p in dist) dist[p]++; else dist.unknown++;
      });

      // Build pipeline stages
      const stages = [
        { name: 'Sourced', count: totalCount || 0, color: '#64748b' },
        { name: 'Enriched', count: enrichedCount || 0, color: '#3b82f6' },
        { name: 'Matched', count: stageData?.filter(c => (c.score || 0) > 0.35).length || 0, color: '#8b5cf6' },
        { name: 'Outreach Ready', count: stageData?.filter(c => (c.score || 0) > 0.55).length || 0, color: '#f59e0b' },
        { name: 'Contacted', count: 0, color: '#ef4444' },
        { name: 'Replied', count: 0, color: '#10b981' },
        { name: 'Placed', count: 0, color: '#059669' },
      ];

      // Recent activity (mock for now)
      const activity = [
        { candidate: 'Sarah Chen', pool: 'A', time: '2 min ago', action: 'Enriched' },
        { candidate: 'Michael Park', pool: 'B', time: '15 min ago', action: 'Matched' },
        { candidate: 'Lisa Wang', pool: 'C', time: '1 hour ago', action: 'Sourced' },
      ];

      // Source performance (mock for now)
      const sources = [
        { name: 'GitHub', candidates: 12, enriched: 10, successRate: 83, avgTime: '2.3s' },
        { name: 'arXiv', candidates: 20, enriched: 18, successRate: 90, avgTime: '0.8s' },
        { name: 'EXA', candidates: 0, enriched: 0, successRate: 0, avgTime: 'N/A' },
        { name: 'StackExchange', candidates: 0, enriched: 0, successRate: 0, avgTime: 'N/A' },
        { name: 'dev.to', candidates: 3, enriched: 2, successRate: 67, avgTime: '1.1s' },
        { name: 'HackerNews', candidates: 20, enriched: 15, successRate: 75, avgTime: '0.5s' },
      ];

      // Pool distribution
      const poolDistData = [
        { pool: 'A', count: dist.A, color: '#34d399' },
        { pool: 'B', count: dist.B, color: '#60a5fa' },
        { pool: 'C', count: dist.C, color: '#fbbf24' },
        { pool: 'Unknown', count: dist.unknown, color: '#94a3b8' },
      ];

      setStats({
        totalCandidates: totalCount || 0,
        enriched: enrichedCount || 0,
        matched: stages[2].count,
        outreachReady: stages[3].count,
        poolDistribution: dist,
      });
      setPipelineStages(stages);
      setPoolDist(poolDistData);
      setRecentActivity(activity);
      setSourcePerf(sources);
      setPoolDist(poolDistData);
    } catch (e) {
      console.error('Failed to fetch dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Center style={{ minHeight: '60vh' }}>
        <Loader size="lg" color="emerald" />
      </Center>
    );
  }

  return (
    <Stack gap="md">
      <Flex justify="space-between" wrap gap="md">
        <Group>
          <Title order={2}>Overview</Title>
          <Badge variant="filled" color="green">Live</Badge>
        </Group>
        <Group gap="xs">
          <Button leftSection={<IconRefresh size={16} />} onClick={() => window.location.reload()}>Refresh</Button>
        </Group>
      </Flex>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} gap="md">
        <KPICard
          title="Total Candidates"
          value={stats.totalCandidates}
          icon={IconUsers}
          change={`${stats.enriched} enriched`}
        />
        <KPICard
          title="Enriched"
          value={stats.enriched}
          icon={IconUserCheck}
          color="blue"
          change={`${stats.enriched > 0 ? Math.round((stats.enriched / stats.totalCandidates) * 100) : 0}% of total`}
        />
        <KPICard
          title="Matched"
          value={stats.matched}
          icon={IconTarget}
          color="violet"
          change={`${stats.matched > 0 ? Math.round((stats.matched / stats.totalCandidates) * 100) : 0}% match rate`}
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
          <PipelineFunnel stages={pipelineStages} />
        </Grid.Col>
        <Grid.Col span={4}>
          <PoolDistributionChart data={poolDist} />
        </Grid.Col>
        <Grid.Col span={6}>
          <RecentActivity activities={recentActivity} />
        </Grid.Col>
        <Grid.Col span={6}>
          <SourcePerformanceTable sources={sourcePerf} />
        </Grid.Col>
      </Grid>

      <Flex justify="center" mt="md">
        <Button leftSection={<IconRefresh size={16} />} onClick={() => window.location.reload()}>
          Refresh Dashboard
        </Button>
      </Flex>
    </Stack>
  );
}

export default OverviewTab;