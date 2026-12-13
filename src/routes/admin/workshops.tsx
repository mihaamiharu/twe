import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Mail, MessageSquare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DataTablePagination } from '@/components/admin/data-table-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  formatCsvCell,
  WORKSHOP_APPLICATION_STATUSES,
  WORKSHOP_DEPOSIT_PREFERENCES,
  type WorkshopApplicationStatus,
  type WorkshopDepositPreference,
} from '@/lib/workshop-application';
import {
  getAdminWorkshopApplications,
  updateWorkshopApplication,
} from '@/server/admin/workshops.fn';

export const Route = createFileRoute('/admin/workshops')({
  component: WorkshopApplicationsManager,
});

function formatQaExperience(value: string): string {
  switch (value) {
    case 'manual_lt_1y':
      return 'QA Manual (< 1 thn)';
    case 'manual_1_3y':
      return 'QA Manual (1–3 thn)';
    case 'manual_3y_plus':
      return 'QA Manual (3+ thn)';
    case 'junior_automation':
      return 'Junior Automation';
    case 'other':
      return 'Lainnya';
    default:
      return value;
  }
}

function formatCodingExperience(value: string): string {
  switch (value) {
    case 'none':
      return 'Belum pernah ngoding';
    case 'postman_basic':
      return 'Postman / API manual';
    case 'some_automation':
      return 'Pernah script automation';
    default:
      return value;
  }
}

function formatStatusLabel(status: WorkshopApplicationStatus): string {
  switch (status) {
    case 'APPLIED':
      return 'Applied';
    case 'SHORTLISTED':
      return 'Shortlisted';
    case 'INVITED':
      return 'Invited (Pre-Work)';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'WAITLISTED':
      return 'Waitlisted';
    case 'DECLINED':
      return 'Declined';
  }
}

function isApplicationStatus(
  value: string,
): value is WorkshopApplicationStatus {
  return (WORKSHOP_APPLICATION_STATUSES as readonly string[]).includes(value);
}

function isDepositFilter(
  value: string,
): value is 'ALL' | WorkshopDepositPreference {
  return (
    value === 'ALL' ||
    (WORKSHOP_DEPOSIT_PREFERENCES as readonly string[]).includes(value)
  );
}

function WorkshopApplicationsManager() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | WorkshopApplicationStatus
  >('ALL');
  const [depositFilter, setDepositFilter] = useState<
    'ALL' | WorkshopDepositPreference
  >('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] =
    useState<WorkshopApplicationStatus>('APPLIED');
  const [draftNotes, setDraftNotes] = useState('');

  const { data: applications, isLoading } = useQuery({
    queryKey: ['admin-workshop-applications'],
    queryFn: async () => {
      const res = await getAdminWorkshopApplications();
      if (!res.success) {
        throw new Error(res.error || 'Failed to fetch workshop applications');
      }
      return res.data;
    },
  });

  type ApplicationRow = NonNullable<typeof applications>[number];

  const selectedApplication = useMemo(() => {
    if (!applications || !selectedId) return null;
    return applications.find((item) => item.id === selectedId) ?? null;
  }, [applications, selectedId]);

  const counts = useMemo(() => {
    const list = applications ?? [];
    return {
      total: list.length,
      shortlisted: list.filter((item) => item.status === 'SHORTLISTED').length,
      confirmed: list.filter((item) => item.status === 'CONFIRMED').length,
      waiver: list.filter(
        (item) => item.depositPreference === 'WAIVER_REQUESTED',
      ).length,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const list = applications ?? [];
    return list.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (depositFilter !== 'ALL' && item.depositPreference !== depositFilter) {
        return false;
      }
      return true;
    });
  }, [applications, statusFilter, depositFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / pageSize),
  );
  const paginatedApplications = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredApplications.slice(start, start + pageSize);
  }, [filteredApplications, currentPage, pageSize]);

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      status: WorkshopApplicationStatus;
      adminNotes: string;
    }) => {
      const res = await updateWorkshopApplication({ data: payload });
      if (!res.success) {
        throw new Error(res.error || 'Failed to update workshop application');
      }
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-applications'],
      });
      toast.success('Application updated');
      setSelectedId(null);
    },
    onError: () => {
      toast.error('Failed to update application');
    },
  });

  function openReview(row: ApplicationRow) {
    setSelectedId(row.id);
    setDraftStatus(row.status);
    setDraftNotes(row.adminNotes ?? '');
  }

  function handleExportCsv() {
    if (!filteredApplications.length) {
      toast.error('No applications to export');
      return;
    }

    const headers = [
      'ID',
      'Cohort',
      'Status',
      'Name',
      'Email',
      'Contact',
      'QA Experience',
      'Coding Experience',
      'Deposit Preference',
      'Deposit Waiver Reason',
      'Motivation',
      'Admin Notes',
      'Applied At',
    ];

    const lines = [
      headers.map(formatCsvCell).join(','),
      ...filteredApplications.map((row) =>
        [
          row.id,
          row.cohortSlug,
          row.status,
          row.name,
          row.email,
          row.contactHandle,
          formatQaExperience(row.qaExperience),
          formatCodingExperience(row.codingExperience),
          row.depositPreference,
          row.depositWaiverReason ?? '',
          row.motivation,
          row.adminNotes ?? '',
          new Date(row.createdAt).toISOString(),
        ]
          .map(formatCsvCell)
          .join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `workshop_applications_${new Date().toISOString().split('T')[0]}.csv`,
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="p-8 text-center">Loading workshop applications...</div>
    );
  }

  return (
    <div className="container mx-auto space-y-6 p-6 animate-in fade-in-0 duration-200 ease-(--ease-ui-out)">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Workshop Curation
            </h1>
            <p className="mt-1 text-muted-foreground">
              Review Ngulik Playwright Batch 1 applicants, deposit preferences,
              and 5-seat curation status.
            </p>
          </div>
        </div>
        <Button onClick={handleExportCsv} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Pendaftar
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {counts.total}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Shortlisted
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {counts.shortlisted}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Confirmed Seats
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {counts.confirmed} / 5 kursi
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Tanpa Deposit
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {counts.waiver}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="status-filter" className="text-xs">
            Status
          </Label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => {
              const value = e.target.value;
              setStatusFilter(
                value === 'ALL'
                  ? 'ALL'
                  : isApplicationStatus(value)
                    ? value
                    : 'ALL',
              );
              setCurrentPage(1);
            }}
            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="ALL">All statuses</option>
            {WORKSHOP_APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatStatusLabel(status)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Label htmlFor="deposit-filter" className="text-xs">
            Deposit
          </Label>
          <select
            id="deposit-filter"
            value={depositFilter}
            onChange={(e) => {
              const value = e.target.value;
              setDepositFilter(isDepositFilter(value) ? value : 'ALL');
              setCurrentPage(1);
            }}
            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="ALL">All deposit options</option>
            <option value="WILLING">Rp 500 rb</option>
            <option value="WAIVER_REQUESTED">Tanpa Deposit</option>
          </select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Applicant</TableHead>
                <TableHead>Pengalaman</TableHead>
                <TableHead>Deposit</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedApplications.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No workshop applications found.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedApplications.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <ApplicationStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{row.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {row.email}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {row.contactHandle}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-xs">
                        <span className="font-medium">
                          {formatQaExperience(row.qaExperience)}
                        </span>
                        <span className="text-muted-foreground">
                          {formatCodingExperience(row.codingExperience)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DepositBadge preference={row.depositPreference} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openReview(row)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <DataTablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            setPageSize={setPageSize}
            onPageChange={setCurrentPage}
            totalItems={filteredApplications.length}
          />
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedApplication)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="sm:max-w-[640px]">
          {selectedApplication && (
            <>
              <DialogHeader>
                <DialogTitle>Review Applicant</DialogTitle>
                <DialogDescription>
                  {selectedApplication.name} ·{' '}
                  {new Date(selectedApplication.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Email
                    </Label>
                    <div className="text-sm font-medium">
                      <a
                        href={`mailto:${selectedApplication.email}`}
                        className="flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {selectedApplication.email}
                      </a>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      WhatsApp / Telegram
                    </Label>
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                      {selectedApplication.contactHandle}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Pengalaman QA & Ngoding
                    </Label>
                    <p className="text-sm">
                      {formatQaExperience(selectedApplication.qaExperience)} ·{' '}
                      {formatCodingExperience(
                        selectedApplication.codingExperience,
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Deposit Preference
                    </Label>
                    <div>
                      <DepositBadge
                        preference={selectedApplication.depositPreference}
                      />
                    </div>
                  </div>
                </div>

                {selectedApplication.depositPreference ===
                  'WAIVER_REQUESTED' && (
                  <div className="space-y-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
                    <Label className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      Alasan Pengajuan Tanpa Deposit
                    </Label>
                    <p className="whitespace-pre-wrap text-sm">
                      {selectedApplication.depositWaiverReason || '-'}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Tujuan & Kendala (Motivasi)
                  </Label>
                  <div className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-sm">
                    {selectedApplication.motivation}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="review-status">Status Kurasi</Label>
                    <select
                      id="review-status"
                      value={draftStatus}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isApplicationStatus(val)) setDraftStatus(val);
                      }}
                      className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                    >
                      {WORKSHOP_APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {formatStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-notes">Admin Notes</Label>
                  <Textarea
                    id="review-notes"
                    rows={3}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Catatan Pre-Work Gate 48 jam, link /practice, atau hasil follow-up..."
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setSelectedId(null)}
                  disabled={updateMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    updateMutation.mutate({
                      id: selectedApplication.id,
                      status: draftStatus,
                      adminNotes: draftNotes,
                    });
                  }}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApplicationStatusBadge({
  status,
}: {
  status: WorkshopApplicationStatus;
}) {
  switch (status) {
    case 'APPLIED':
      return (
        <Badge
          variant="outline"
          className="border-blue-500/20 bg-blue-500/10 text-blue-600"
        >
          Applied
        </Badge>
      );
    case 'SHORTLISTED':
      return (
        <Badge
          variant="outline"
          className="border-amber-500/20 bg-amber-500/10 text-amber-600"
        >
          Shortlisted
        </Badge>
      );
    case 'INVITED':
      return (
        <Badge
          variant="outline"
          className="border-purple-500/20 bg-purple-500/10 text-purple-600"
        >
          Invited
        </Badge>
      );
    case 'CONFIRMED':
      return (
        <Badge
          variant="outline"
          className="border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
        >
          Confirmed
        </Badge>
      );
    case 'WAITLISTED':
      return <Badge variant="secondary">Waitlisted</Badge>;
    case 'DECLINED':
      return (
        <Badge
          variant="outline"
          className="border-red-500/20 bg-red-500/10 text-red-600"
        >
          Declined
        </Badge>
      );
  }
}

function DepositBadge({
  preference,
}: {
  preference: WorkshopDepositPreference;
}) {
  if (preference === 'WAIVER_REQUESTED') {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      >
        Tanpa Deposit
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    >
      Rp 500 rb
    </Badge>
  );
}
