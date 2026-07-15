'use client';

import { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Title, Text, Badge, Button, Select,
  Table, Group, Flex, Center, Avatar, Divider, Progress,
  Tooltip, Menu, MenuItem, MenuTarget, ActionIcon, Badge as BadgeComponent,
  SimpleGrid, Card, CardSection, TextInput, Stack, ScrollArea,
  Accordion, AccordionControl, AccordionPanel,
  Popover, PopoverTarget, PopoverDropdown, Switch,
  NumberInput, Tabs, Alert, Loader,
  Modal, ModalHeader, ModalBody
} from '@mantine/core';
import {
  IconUsers, IconUserCheck, IconUserPlus, IconSearch, IconFilter,
  IconDownload, IconSettings, IconArrowUp, IconArrowDown,
  IconMail, IconBrandLinkedin, IconBrandGithub, IconClock,
  IconTrendingUp, IconTrendingDown, IconActivity, IconTarget,
  IconMailbox, IconListCheck, IconGauge,
  IconDatabase, IconFileExport, IconRefresh, IconEye,
  IconEdit, IconCopy, IconTrash, IconPlus, IconX,
  IconChevronDown, IconChevronUp, IconColumns,
  IconLayoutDashboard, IconChartBar, IconChartLine, IconDashboard,
  IconFileText, IconMessageCircle,
  IconSend, IconCircle, IconAlertCircle,
  IconCalendar, IconMapPin, IconBuilding, IconBriefcase,
  IconStar, IconFlag, IconKey, IconLock
} from '@tabler/icons-react';
import { format, formatDistanceToNow } from 'date-fns';
import { supabase } from '../lib/supabase';

type Candidate = {
  id: string;
  name: string;
  headline?: string;
  location?: string;
  email?: string;
  linkedin?: string;
  pool?: 'A' | 'B' | 'C';
  score: number;
  seniority?: string;
  years_experience?: number;
  skills?: string[];
  enrichment_status?: string;
  source_url?: string;
  current_company?: string;
  platform_role?: string;
  customer_facing?: string;
  conference_speaker?: boolean;
  created_at: string;
};

type Role = {
  role_key: string;
  title: string;
  team?: string;
  location?: string;
  status: string;
  candidate_count: number;
  created_at: string;
};

type PipelineStage = {
  id: string;
  name: string;
  count: number;
  candidates: Candidate[];
};

const POOL_COLORS = {
  A: { bg: 'rgba(16, 185, 129, 0.15)', color: '#34d399', label: 'Pool A - Vendor Alumni' },
  B: { bg: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', label: 'Pool B - Enterprise Operators' },
  C: { bg: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', label: 'Pool C - Opportunistic' },
  unknown: { bg: 'rgba(148, 163, 184, 0.15)', color: '#94a3b8', label: 'Unknown' },
};

const SCORE_COLORS = [
  { min: 0.8, color: '#10b981', label: 'Strong' },
  { min: 0.6, color: '#34d399', label: 'Good' },
  { min: 0.4, color: '#f59e0b', label: 'Fair' },
  { min: 0, color: '#ef4444', label: 'Weak' },
];

function ScoreGauge({ score }: { score: number }) {
  const color = SCORE_COLORS.find(c => score >= c.min) || SCORE_COLORS[3];
  const value = Math.round(score * 100);
  return (
    <Tooltip label={`Fit Score: ${value}%`}>
      <div
        className="gauge"
        style={{
          background: `conic-gradient(${color.color} ${value * 3.6}deg, #334155 0deg)`,
          width: 70,
          height: 70,
        }}
      >
        <div style={{
          width: 50, height: 50, borderRadius: '50%',
          background: '#0f172a', display: 'flex', alignItems: 'center',
          justifyContent: 'center', margin: '10px auto 0',
          fontSize: 18, fontWeight: 700, color: color.color
        }}>
          {value}%
        </div>
      </div>
    </Tooltip>
  );
}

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

function CandidateRow({ candidate, onAction }: { candidate: Candidate; onAction: (c: Candidate, action: string) => void }) {
  const poolConfig = POOL_COLORS[candidate.pool as keyof typeof POOL_COLORS] || POOL_COLORS.unknown;
  const scoreColor = SCORE_COLORS.find(c => candidate.score >= c.min) || SCORE_COLORS[3];

  return (
    <tr style={{ cursor: 'pointer' }} onClick={() => onAction(candidate, 'view')}>
      <td>
        <Flex gap="xs" align="center">
          <Avatar
            size={36}
            radius="xl"
            src={candidate.email ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${candidate.name}` : undefined}
          >
            {candidate.name.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Text weight={500} size="sm">{candidate.name}</Text>
            <Text size="xs" color="dimmed">{candidate.headline || candidate.current_company || 'No headline'}</Text>
          </Box>
        </Flex>
      </td>
      <td>
        <PoolBadge pool={candidate.pool} />
      </td>
      <td>
        <ScoreGauge score={candidate.score} />
      </td>
      <td>
        <Text size="sm">{candidate.years_experience ? `${candidate.years_experience} yrs` : 'N/A'}</Text>
      </td>
      <td>
        <Text size="sm" color="dimmed">{candidate.location || 'Remote'}</Text>
      </td>
      <td>
        <Text size="sm">{candidate.enrichment_status || 'pending'}</Text>
      </td>
      <td>
        <Group gap="xs">
          <ActionIcon size="sm" variant="subtle" onClick={(e) => { e.stopPropagation(); onAction(candidate, 'outreach'); }} aria-label="View outreach">
            <IconMail size={16} />
          </ActionIcon>
          <ActionIcon size="sm" variant="subtle" onClick={(e) => { e.stopPropagation(); onAction(candidate, 'copy'); }} aria-label="Copy email">
            <IconCopy size={16} />
          </ActionIcon>
          <Menu>
            <MenuTarget>
              <ActionIcon size="sm" variant="subtle" aria-label="More actions">
                <IconChevronDown size={16} />
              </ActionIcon>
            </MenuTarget>
            <MenuDropdown>
              <MenuItem onClick={() => onAction(candidate, 'accept')}>
                <IconCheckCircle size={16} /> Accept
              </MenuItem>
              <MenuItem onClick={() => onAction(candidate, 'reject')}>
                <IconX size={16} /> Reject
              </MenuItem>
              <MenuItem onClick={() => onAction(candidate, 'maybe')}>
                <IconFlag size={16} /> Maybe
              </MenuItem>
              <Divider my="xs" />
              <MenuItem onClick={() => onAction(candidate, 'copy')}>
                <IconCopy size={16} /> Copy Email
              </MenuItem>
            </MenuDropdown>
          </Menu>
        </Group>
      </td>
    </tr>
  );
}

function CandidatesTab() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [poolFilter, setPoolFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'score' | 'created_at' | 'name'>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [outreachModalOpen, setOutreachModalOpen] = useState(false);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .order('data_completeness', { ascending: false })
        .limit(200);

      if (error) throw error;
      setCandidates(data || []);
    } catch (e) {
      console.error('Failed to fetch candidates:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = (candidate: Candidate, action: string) => {
    switch (action) {
      case 'view':
        setSelectedCandidate(candidate);
        setModalOpen(true);
        break;
      case 'outreach':
        setSelectedCandidate(candidate);
        setOutreachModalOpen(true);
        break;
      case 'accept':
        updateCandidateStatus(candidate, 'accepted');
        break;
      case 'reject':
        updateCandidateStatus(candidate, 'rejected');
        break;
      case 'maybe':
        updateCandidateStatus(candidate, 'maybe');
        break;
      case 'copy':
        navigator.clipboard.writeText(candidate.email || '');
        break;
    }
  };

  const updateCandidateStatus = async (candidate: Candidate, action: string) => {
    try {
      const { error } = await supabase
        .from('candidate_feedback')
        .upsert({
          candidate_id: candidate.id,
          role_key: 'manual',
          recruiter_action: action,
          score_at_feedback: candidate.score,
          notes: `Manual ${action} via dashboard`,
        }, { onConflict: 'candidate_id,role_key' });
      if (error) throw error;
      alert(`Candidate ${action}`);
    } catch (e) {
      console.error('Failed to update status:', e);
    }
  };

  const filteredCandidates = candidates
    .filter(c => {
      if (poolFilter !== 'all' && c.pool !== poolFilter) return false;
      if (c.score < scoreFilter) return false;
      if (search && !c.name.toLowerCase().includes(search.toLowerCase()) &&
          !c.headline?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'score') return dir * (a.score - b.score);
      if (sortBy === 'name') return dir * a.name.localeCompare(b.name);
      return dir * (new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    });

  const paginated = filteredCandidates.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredCandidates.length / pageSize);

  return (
    <Stack gap="md">
      <Flex justify="space-between" wrap gap="md">
        <Group>
          <Title order={3}>Candidates</Title>
          <Badge variant="filled" color="green">{filteredCandidates.length} candidates</Badge>
        </Group>
        <Group gap="xs">
          <Button
            leftSection={<IconFileExport size={16} />}
            onClick={() => {
              const csv = ['Name,Headline,Location,Pool,Score,Seniority,Years,Email,LinkedIn,Source']
                .concat(filteredCandidates.map(c =>
                  `"${c.name}","${c.headline || ''}","${c.location || ''}","${c.pool || ''}",${c.score},"${c.seniority || ''}",${c.years_experience || ''},"${c.email || ''}","${c.linkedin || ''}","${c.source_url || ''}"`
                ))
                .join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `candidates-${format(new Date(), 'yyyy-MM-dd')}.csv`;
              a.click();
            }}
          >
            Export CSV
          </Button>
          <Button variant="subtle" leftSection={<IconRefresh size={16} />} onClick={fetchCandidates}>Refresh</Button>
        </Group>
      </Flex>

      <Grid style={{ gap: 'md' }}>
        <Grid.Col span={12}>
          <Paper p="md" radius="md" withBorder>
            <Group justify="space-between" wrap gap="sm">
              <TextInput
                placeholder="Search by name, headline, company..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                leftSection={<IconSearch size={18} />}
                style={{ width: 300 }}
              />
              <Select
                data={[
                  { value: 'all', label: 'All Pools' },
                  { value: 'A', label: 'Pool A - Vendor Alumni' },
                  { value: 'B', label: 'Pool B - Enterprise Ops' },
                  { value: 'C', label: 'Pool C - Opportunistic' },
                ]}
                value={poolFilter}
                onChange={v => { setPoolFilter(v); setPage(1); }}
                style={{ width: 220 }}
                placeholder="Filter by pool"
              />
              <NumberInput
                label="Min Score"
                value={scoreFilter * 100}
                onChange={v => { setScoreFilter((v || 0) / 100); setPage(1); }}
                min={0} max={100} step={5} suffix="%"
                style={{ width: 140 }}
              />
              <Select
                data={[
                  { value: 'score', label: 'Sort by Score' },
                  { value: 'name', label: 'Sort by Name' },
                  { value: 'created_at', label: 'Sort by Date' },
                ]}
                value={sortBy}
                onChange={v => { setSortBy(v as any); setPage(1); }}
                style={{ width: 180 }}
              />
              <ActionIcon
                variant={sortDir === 'asc' ? 'filled' : 'subtle'}
                onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
                aria-label="Toggle sort direction"
              >
                {sortDir === 'asc' ? <IconArrowUp size={16} /> : <IconArrowDown size={16} />}
              </ActionIcon>
            </Group>
          </Paper>
        </Grid.Col>
      </Grid>

      <Paper p="md" radius="md" withBorder>
        {loading ? (
          <Center py="xl">
            <Loader size="lg" color="emerald" />
          </Center>
        ) : (
          <ScrollArea type="auto" style={{ maxHeight: 600 }}>
            <Table>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Pool</th>
                  <th>Score</th>
                  <th>Exp</th>
                  <th>Location</th>
                  <th>Enrichment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      No candidates found. Adjust filters or run a harvest.
                    </td>
                  </tr>
                ) : (
                  paginated.map(c => <CandidateRow key={c.id} candidate={c} onAction={handleAction} />)
                )}
              </tbody>
            </Table>
          </ScrollArea>
        )}

        <Group justify="center" mt="md" gap="xs">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <Button
              key={p}
              variant={page === p ? 'filled' : 'subtle'}
              size="sm"
              onClick={() => setPage(p)}
            >
              {p}
            </Button>
          ))}
        </Group>
      </Paper>
    </Stack>
  );
}

export default CandidatesTab;