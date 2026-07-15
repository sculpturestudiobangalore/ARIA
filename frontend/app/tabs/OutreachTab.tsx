'use client';

import { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Title, Text, Badge, Button, Group,
  SimpleGrid, Card, CardSection, Progress, ScrollArea,
  Table, TextInput, Select, ActionIcon, Menu, MenuItem,
  MenuTarget, MenuDropdown, Divider, Icon, Alert, AlertIcon, Loader,
  Tooltip, Flex, Stack, Center, SimpleGrid, NumberInput, Tabs, Tab,
  SegmentedControl, Switch, Avatar,
  Popover, PopoverTarget, PopoverDropdown, CopyButton, Notification,
  Modal, ModalHeader, ModalBody, ModalFooter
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
  IconCheck, IconX, IconFilter as IconFilterIcon, IconSearch, IconKanban,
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

function OutreachTab() {
  const [outreach, setOutreach] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [poolFilter, setPoolFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [selectedOutreach, setSelectedOutreach] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editedPitch, setEditedPitch] = useState('');
  const [editedSubject, setEditedSubject] = useState('');
  const [editedFollowUp, setEditedFollowUp] = useState('');

  useEffect(() => {
    fetchOutreach();
    fetchCandidates();
  }, []);

  const fetchOutreach = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('outreach_strategies')
        .select('*, candidates!inner(name, headline, location, pool, email, linkedin_url, score)')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      setOutreach(data || []);
    } catch (e) {
      console.error('Failed to fetch outreach:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCandidates = async () => {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('id, name, headline, location, pool, email, linkedin_url, score')
        .neq('enrichment_status', 'failed')
        .order('score', { ascending: false })
        .limit(200);

      if (error) throw error;
      setCandidates(data || []);
    } catch (e) {
      console.error('Failed to fetch candidates:', e);
    }
  };

  const filteredOutreach = outreach
    .filter(o => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (poolFilter !== 'all' && o.candidates?.pool !== poolFilter) return false;
      if (search && !o.candidates?.name?.toLowerCase().includes(search.toLowerCase()) &&
          !o.candidates?.headline?.toLowerCase().includes(search.toLowerCase()) &&
          !o.subject_line?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const paginated = filteredOutreach.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredOutreach.length / pageSize);

  const openEdit = (o: any) => {
    setSelectedOutreach(o);
    setEditedSubject(o.subject_line);
    setEditedPitch(o.pitch);
    setEditedFollowUp(o.follow_up);
    setEditMode(true);
    setModalOpen(true);
  };

  const openView = (o: any) => {
    setSelectedOutreach(o);
    setEditMode(false);
    setModalOpen(true);
  };

  const saveOutreach = async () => {
    if (!selectedOutreach) return;
    try {
      const { error } = await supabase
        .from('outreach_strategies')
        .update({
          subject_line: editedSubject,
          pitch: editedPitch,
          follow_up: editedFollowUp,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedOutreach.id);

      if (error) throw error;
      alert('Outreach saved!');
      setModalOpen(false);
      fetchOutreach();
    } catch (e) {
      console.error('Failed to save:', e);
      alert('Failed to save outreach');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const sendEmail = (o: any) => {
    const subject = encodeURIComponent(o.subject_line);
    const body = encodeURIComponent(o.pitch);
    const email = o.candidates?.email;
    if (email) {
      window.open(`mailto:${email}?subject=${subject}&body=${body}`);
    } else {
      alert('No email available for this candidate');
    }
  };

  return (
    <Stack gap="md">
      <Flex justify="space-between" wrap gap="md">
        <Group>
          <Title order={2}>Outreach</Title>
          <Badge variant="filled" color="green">Live</Badge>
        </Group>
        <Group gap="xs">
          <Button leftSection={<IconRefresh size={16} />} onClick={fetchOutreach}>Refresh</Button>
        </Group>
      </Flex>

      <Grid style={{ gap: 'md' }}>
        <Grid.Col span={12}>
          <Paper p="md" radius="md" withBorder>
            <Group justify="space-between" wrap gap="sm">
              <TextInput
                placeholder="Search by name, subject, pitch..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                leftSection={<IconSearch size={18} />}
                style={{ width: 300 }}
              />
              <Select
                data={[
                  { value: 'all', label: 'All Status' },
                  { value: 'drafted', label: 'Drafted' },
                  { value: 'sent', label: 'Sent' },
                  { value: 'replied', label: 'Replied' },
                ]}
                value={statusFilter}
                onChange={v => { setStatusFilter(v); setPage(1); }}
                style={{ width: 180 }}
                placeholder="Filter by status"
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
          <>
            <ScrollArea type="auto" style={{ maxHeight: 600 }}>
              <Table>
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Pool</th>
                    <th>Score</th>
                    <th>Subject</th>
                    <th>Pitch Preview</th>
                    <th>Follow-up</th>
                    <th>Channel</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                        No outreach drafts found. Run a match to generate outreach strategies.
                      </td>
                    </tr>
                  ) : (
                    paginated.map(o => (
                      <tr key={o.id}>
                        <td>
                          <Flex gap="xs" align="center">
                            <Avatar
                              size={36}
                              radius="xl"
                              src={o.candidates?.email ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${o.candidates.name}` : undefined}
                            >
                              {o.candidates?.name?.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Text weight={500} size="sm">{o.candidates?.name}</Text>
                              <Text size="xs" color="dimmed">{o.candidates?.headline || o.candidates?.headline || 'No headline'}</Text>
                            </Box>
                          </Flex>
                        </td>
                        <td>
                          <PoolBadge pool={o.candidates?.pool} />
                        </td>
                        <td>
                          <Badge
                            variant={o.candidates?.score >= 0.7 ? 'filled' : o.candidates?.score >= 0.5 ? 'light' : 'subtle'}
                            color={o.candidates?.score >= 0.7 ? 'green' : o.candidates?.score >= 0.5 ? 'yellow' : 'red'}
                          >
                            {Math.round((o.candidates?.score || 0) * 100)}%
                          </Badge>
                        </td>
                        <td>
                          <Text size="sm" style={{ maxWidth: 250, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {o.subject_line}
                          </Text>
                        </td>
                        <td>
                          <Text size="sm" color="dimmed" style={{ maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {o.pitch?.slice(0, 100)}...
                          </Text>
                        </td>
                        <td>
                          <Text size="xs" color="dimmed" style={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {o.follow_up?.slice(0, 80)}...
                          </Text>
                        </td>
                        <td>
                          <Badge variant="light" color="blue">{o.primary_channel}</Badge>
                        </td>
                        <td>
                          <Text size="xs" color="dimmed">{formatDistanceToNow(new Date(o.created_at), { addSuffix: true })}</Text>
                        </td>
                        <td>
                          <Group gap="xs">
                            <ActionIcon size="sm" variant="subtle" onClick={() => openView(o)} aria-label="View">
                              <IconEye size={16} />
                            </ActionIcon>
                            <ActionIcon size="sm" variant="subtle" onClick={() => openEdit(o)} aria-label="Edit">
                              <IconEdit size={16} />
                            </ActionIcon>
                            <Menu>
                              <MenuTarget>
                                <ActionIcon size="sm" variant="subtle" aria-label="More">
                                  <IconChevronDown size={16} />
                                </ActionIcon>
                              </MenuTarget>
                              <MenuDropdown>
                                <MenuItem onClick={() => { copyToClipboard(o.subject_line); copyToClipboard(o.pitch); }}>
                                  <IconCopy size={16} /> Copy Pitch
                                </MenuItem>
                                <MenuItem onClick={() => sendEmail(o)} leftSection={<IconMail size={16} />}>
                                  Send via Gmail
                                </MenuItem>
                                <MenuItem onClick={() => copyToClipboard(o.candidates?.linkedin_url || '')} leftSection={<IconBrandLinkedin size={16} />}>
                                  Copy LinkedIn
                                </MenuItem>
                                <Divider my="xs" />
                                <MenuItem onClick={() => updateStatus(o.id, 'sent')} color="blue" leftSection={<IconSend size={16} />}>
                                  Mark as Sent
                                </MenuItem>
                                <MenuItem onClick={() => updateStatus(o.id, 'replied')} color="green" leftSection={<IconCheckCircle size={16} />}>
                                  Mark as Replied
                                </MenuItem>
                              </MenuDropdown>
                            </Menu>
                          </Group>
                        </td>
                      </tr>
                    ))}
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
        </Grid.Col>
      </Grid>

      {/* Outreach Modal */}
      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} size="70%" centered>
        <ModalHeader>
          {editMode ? 'Edit Outreach' : 'View Outreach'}
        </ModalHeader>
        <ModalBody style={{ paddingTop: 0 }}>
          {editMode ? (
            <Stack gap="md">
              <Stack gap="xs">
                <Text size="sm" weight={500}>Subject Line</Text>
                <TextInput
                  value={editedSubject}
                  onChange={e => setEditedSubject(e.target.value)}
                  placeholder="Subject line"
                />
              </Stack>
              <Stack gap="xs">
                <Text size="sm" weight={500}>Pitch</Text>
                <Textarea
                  value={editedPitch}
                  onChange={e => setEditedPitch(e.target.value)}
                  rows={8}
                  placeholder="Pitch body..."
                />
              </Stack>
              <Stack gap="xs">
                <Text size="sm" weight={500}>Follow-up</Text>
                <Textarea
                  value={editedFollowUp}
                  onChange={e => setEditedFollowUp(e.target.value)}
                  rows={4}
                  placeholder="Follow-up message..."
                />
              </Stack>
              <Group gap="xs" justify="flex-end" mt="md">
                <Button variant="subtle" onClick={() => { setEditMode(false); setModalOpen(false); }}>Cancel</Button>
                <Button onClick={saveOutreach}>Save Changes</Button>
              </Group>
            </Stack>
          ) : (
            <Stack gap="md">
              <Group gap="xs" wrap>
                <Badge variant="dot" color="blue" size="sm" />
                <Text size="sm" weight={500}>{selectedOutreach?.candidates?.name}</Text>
                <PoolBadge pool={selectedOutreach?.candidates?.pool} />
              </Group>
              <Divider />
              <Stack gap="xs">
                <Text size="sm" weight={500}>Subject</Text>
                <Text>{selectedOutreach?.subject_line}</Text>
                <ActionIcon size="sm" variant="subtle" onClick={() => copyToClipboard(selectedOutreach?.subject_line)} aria-label="Copy subject">
                  <IconCopy size={16} />
                </ActionIcon>
              </Stack>
              <Divider />
              <Stack gap="xs">
                <Text size="sm" weight={500}>Pitch</Text>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{selectedOutreach?.pitch}</Text>
                <ActionIcon size="sm" variant="subtle" onClick={() => copyToClipboard(selectedOutreach?.pitch)} aria-label="Copy pitch">
                  <IconCopy size={16} />
                </ActionIcon>
              </Stack>
              <Divider />
              <Stack gap="xs">
                <Text size="sm" weight={500}>Follow-up</Text>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{selectedOutreach?.follow_up}</Text>
                <ActionIcon size="sm" variant="subtle" onClick={() => copyToClipboard(selectedOutreach?.follow_up)} aria-label="Copy follow-up">
                  <IconCopy size={16} />
                </ActionIcon>
              </Stack>
              <Divider />
              <Stack gap="xs">
                <Text size="sm" weight={500}>Candidate Info</Text>
                <Grid gap="xs" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <Group>
                    <Text size="xs" color="dimmed">Email</Text>
                    <Text>{selectedOutreach?.candidates?.email || 'N/A'}</Text>
                    <ActionIcon size="xs" variant="subtle" onClick={() => copyToClipboard(selectedOutreach?.candidates?.email)}><IconCopy size={14} /></ActionIcon>
                  </Group>
                  <Group>
                    <Text size="xs" color="dimmed">LinkedIn</Text>
                    <Text>{selectedOutreach?.candidates?.linkedin_url || 'N/A'}</Text>
                    <ActionIcon size="xs" variant="subtle" onClick={() => copyToClipboard(selectedOutreach?.candidates?.linkedin_url)}><IconCopy size={14} /></ActionIcon>
                  </Group>
                  <Group>
                    <Text size="xs" color="dimmed">Score</Text>
                    <Badge variant={selectedOutreach?.candidates?.score >= 0.7 ? 'filled' : selectedOutreach?.candidates?.score >= 0.5 ? 'light' : 'subtle'} color={selectedOutreach?.candidates?.score >= 0.7 ? 'green' : selectedOutreach?.candidates?.score >= 0.5 ? 'yellow' : 'red'}>
                      {Math.round((selectedOutreach?.candidates?.score || 0) * 100)}%
                    </Badge>
                  </Group>
                  <Group>
                    <Text size="xs" color="dimmed">Channel</Text>
                    <Badge variant="light" color="blue">{selectedOutreach?.primary_channel}</Badge>
                  </Group>
                </Grid>
              </Stack>
              <Divider />
              <Group gap="xs" mt="md">
                <Button leftSection={<IconMail size={16} />} onClick={() => sendEmail(selectedOutreach)}>
                  Send via Gmail
                </Button>
                <Button variant="subtle" leftSection={<IconEdit size={16} />} onClick={() => setEditMode(true)}>
                  Edit
                </Button>
              </Group>
            </Stack>
          )}
        </ModalBody>
        <ModalFooter>
          {editMode ? (
            <Group gap="xs" justify="flex-end">
              <Button variant="subtle" onClick={() => { setEditMode(false); setModalOpen(false); }}>Close</Button>
              <Button onClick={saveOutreach}>Save Changes</Button>
            </Group>
          ) : (
            <Group gap="xs" justify="flex-end">
              <Button variant="subtle" onClick={() => setModalOpen(false)}>Close</Button>
              <Button leftSection={<IconEdit size={16} />} onClick={() => setEditMode(true)}>Edit</Button>
            </Group>
          )}
        </ModalFooter>
      </Modal>
    </Stack>
  );
}

export default OutreachTab;