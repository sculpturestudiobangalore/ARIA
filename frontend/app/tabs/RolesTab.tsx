'use client';

import { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Title, Text, Badge, Button, Group,
  SimpleGrid, Card, CardSection, Progress, ScrollArea,
  Table, TextInput, Select, ActionIcon, Menu, MenuTarget, MenuDropdown, MenuItem,
  Divider, Alert, AlertIcon, Loader, Tooltip, Flex,
  SegmentedControl, NumberInput, Switch
} from '@mantine/core';
import {
  IconUsers, IconUserCheck, IconTarget, IconFilter,
  IconActivity, IconGauge, IconTrendingUp, IconTrendingDown,
  IconRefresh, IconDownload, IconSettings, IconChevronDown,
  IconChevronUp, IconEye, IconEdit, IconCopy, IconFlag,
  IconStar, IconClock, IconCalendar, IconMapPin, IconBuilding,
  IconBrandLinkedin, IconMail, IconBrandGithub, IconCheckCircle,
  IconAlertCircle, IconArrowLeft, IconArrowRight, IconDatabase,
  IconFileExport, IconListCheck, IconLayoutDashboard, IconKanban,
  IconChartBar, IconChartLine, IconMessageCircle, IconSend,
  IconCheck, IconX, IconFilter as IconFilterIcon, IconSearch
} from '@tabler/icons-react';
import { supabase } from '../lib/supabase';
import { format, formatDistanceToNow } from 'date-fns';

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
    <Card radius="md" withBorder p="md" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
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
    </Card>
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

function RolesTab() {
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('open_roles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRoles(data || []);
    } catch (e) {
      console.error('Failed to fetch roles:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredRoles = roles
    .filter(r => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search && !r.title.toLowerCase().includes(search.toLowerCase()) &&
          !r.role_key.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const paginated = filteredRoles.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredRoles.length / pageSize);

  return (
    <Stack gap="md">
      <Flex justify="space-between" wrap gap="md">
        <Group>
          <Title order={3}>Open Roles</Title>
          <Badge variant="filled" color="green">{filteredRoles.length} roles</Badge>
        </Group>
        <Group gap="xs">
          <Button leftSection={<IconRefresh size={16} />} onClick={fetchRoles}>Refresh</Button>
          <Button leftSection={<IconFileExport size={16} />} variant="subtle">Export</Button>
        </Group>
      </Flex>

      <Grid style={{ gap: 'md' }}>
        <Grid.Col span={12}>
          <Paper p="md" radius="md" withBorder>
            <Group justify="space-between" wrap gap="sm">
              <TextInput
                placeholder="Search roles..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                leftSection={<IconSearch size={18} />}
                style={{ width: 300 }}
              />
              <Select
                data={[
                  { value: 'all', label: 'All Status' },
                  { value: 'active', label: 'Active' },
                  { value: 'pending_review', label: 'Pending Review' },
                  { value: 'closed', label: 'Closed' },
                ]}
                value={statusFilter}
                onChange={v => { setStatusFilter(v); setPage(1); }}
                style={{ width: 200 }}
                placeholder="Filter by status"
              />
            </Group>
          </Paper>
        </Grid.Col>
      </Grid>

      <Paper p="md" radius="md" withBorder>
        {loading ? (
          <Center py="xl"><Loader size="lg" color="emerald" /></Center>
        ) : (
          <>
            <ScrollArea type="auto" style={{ maxHeight: 500 }}>
              <Table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Team</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Candidates</th>
                    <th>Threshold</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No roles found</td></tr>
                  ) : (
                    paginated.map(r => (
                      <tr key={r.role_key}>
                        <td>
                          <Text weight={500}>{r.title}</Text>
                          <Text size="xs" color="dimmed">{r.role_key}</Text>
                        </td>
                        <td>{r.team || '-'}</td>
                        <td>{r.location || 'Remote'}</td>
                        <td>
                          <Badge
                            variant={r.status === 'active' ? 'filled' : r.status === 'pending_review' ? 'light' : 'subtle'}
                            color={r.status === 'active' ? 'green' : r.status === 'pending_review' ? 'yellow' : 'gray'}
                          >
                            {r.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td>{r.candidate_count || 0}</td>
                        <td>{r.min_threshold || 20}</td>
                        <td><Text size="xs" color="dimmed">{formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}</Text></td>
                        <td>
                          <Group gap="xs">
                            <ActionIcon size="sm" variant="subtle" aria-label="View"><IconEye size={16} /></ActionIcon>
                            <ActionIcon size="sm" variant="subtle" aria-label="Edit"><IconEdit size={16} /></ActionIcon>
                            <ActionIcon size="sm" variant="subtle" aria-label="Run harvest"><IconRefresh size={16} /></ActionIcon>
                          </Group>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </Table>
            </ScrollArea>
            <Group justify="center" mt="md" gap="xs">
              {Array.from({ length: Math.ceil(filteredRoles.length / pageSize) }, (_, i) => i + 1).map(p => (
                <Button key={p} variant={page === p ? 'filled' : 'subtle'} size="sm" onClick={() => setPage(p)}>{p}</Button>
              ))}
            </Group>
          </>
        )}
      </Paper>
    </Stack>
  );
}

export default RolesTab;