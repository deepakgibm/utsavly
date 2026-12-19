import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlanTier, PlatformRole } from '@prisma/client';
import { Request } from 'express';
import { Roles } from '../common/decorators/auth.decorators';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import {
  DashboardQueryDto,
  DeleteUserDto,
  SuperAdminAuditQueryDto,
  SuperAdminCreateEventDto,
  SuperAdminCreateGuestDto,
  SuperAdminCreateUserDto,
  SuperAdminEventFunctionDto,
  SuperAdminEventsQueryDto,
  SuperAdminEventStatusDto,
  SuperAdminInvitationsQueryDto,
  SuperAdminRsvpsQueryDto,
  SuperAdminTravelQueryDto,
  SuperAdminUpdateDesignDto,
  SuperAdminUpdateEventDto,
  SuperAdminUpdateGuestDto,
  SuperAdminUpdateRsvpDto,
  SuperAdminUpdateUserDto,
  SuperAdminUsersQueryDto,
  SuspendUserDto,
  UpdateAbuseReportStatusDto,
  UpdatePlanConfigDto,
  UpdatePlatformSettingsDto,
} from './dto/super-admin.dto';
import { SuperAdminService } from './super-admin.service';

@ApiTags('Super Admin')
@Controller('super-admin')
@UseGuards(JwtAuthGuard, RolesGuard, SuperAdminGuard)
@Roles(PlatformRole.SUPER_ADMIN)
@ApiBearerAuth()
export class SuperAdminController {
  constructor(private readonly superAdmin: SuperAdminService) {}

  @Get('search')
  @ApiOperation({ summary: 'Global search across users, events, and guest households' })
  search(@Query('q') q: string) {
    return this.superAdmin.globalSearch(q);
  }

  // Dashboard & Reports
  @Get('dashboard')
  @ApiOperation({ summary: 'Platform overview KPIs, trends, and recent activity' })
  dashboard(@Query() query: DashboardQueryDto) {
    return this.superAdmin.getDashboardStats(query);
  }

  @Get('reports/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-platform-report.csv"')
  @ApiOperation({ summary: 'Export platform metrics summary as CSV' })
  exportReport(@Query() query: DashboardQueryDto) {
    return this.superAdmin.exportPlatformReportCsv(query);
  }

  // Users CRUD
  @Get('users')
  @ApiOperation({ summary: 'List all platform users with filters and sorting' })
  listUsers(@Query() query: SuperAdminUsersQueryDto) {
    return this.superAdmin.listUsers(query);
  }

  @Get('users/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-users.csv"')
  @ApiOperation({ summary: 'Export filtered users as CSV' })
  exportUsers(@Query() query: SuperAdminUsersQueryDto) {
    return this.superAdmin.exportUsersCsv(query);
  }

  @Post('users')
  @ApiOperation({ summary: 'Create a user via secure onboarding/setup link' })
  createUser(
    @CurrentUser() actor: AuthUser,
    @Body() dto: SuperAdminCreateUserDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.createUser(actor.id, dto, req.ip);
  }

  @Get('users/:userId')
  @ApiOperation({ summary: 'Get full user details including events, invitations, guests, RSVPs, and activity' })
  getUser(@Param('userId') userId: string) {
    return this.superAdmin.getUserDetails(userId);
  }

  @Patch('users/:userId')
  @ApiOperation({ summary: 'Update user profile, plan, or status' })
  updateUser(
    @CurrentUser() actor: AuthUser,
    @Param('userId') userId: string,
    @Body() dto: SuperAdminUpdateUserDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateUser(actor.id, userId, dto, req.ip);
  }

  @Post('users/:userId/suspend')
  @ApiOperation({ summary: 'Suspend or reactivate a user account' })
  suspendUser(
    @CurrentUser() actor: AuthUser,
    @Param('userId') userId: string,
    @Body() dto: SuspendUserDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.suspendUser(actor.id, userId, dto, req.ip);
  }

  @Get('users/:userId/impact')
  @ApiOperation({ summary: 'Inspect dependent event/guest/RSVP impact before deleting a user' })
  userDeleteImpact(@Param('userId') userId: string) {
    return this.superAdmin.getUserDeleteImpact(userId);
  }

  @Delete('users/:userId')
  @ApiOperation({ summary: 'Soft-delete a user account (and optionally archive events / delete Firebase account)' })
  deleteUser(
    @CurrentUser() actor: AuthUser,
    @Param('userId') userId: string,
    @Body() dto: DeleteUserDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.softDeleteUser(actor.id, userId, dto || {}, req.ip);
  }

  @Post('users/:userId/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted user account' })
  restoreUser(
    @CurrentUser() actor: AuthUser,
    @Param('userId') userId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.restoreUser(actor.id, userId, req.ip);
  }

  // Events CRUD
  @Get('events')
  @ApiOperation({ summary: 'List all platform events with filtering, sorting, and owner info' })
  listEvents(@Query() query: SuperAdminEventsQueryDto) {
    return this.superAdmin.listEvents(query);
  }

  @Get('events/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-events.csv"')
  @ApiOperation({ summary: 'Export filtered events as CSV' })
  exportEvents(@Query() query: SuperAdminEventsQueryDto) {
    return this.superAdmin.exportEventsCsv(query);
  }

  @Post('events')
  @ApiOperation({ summary: 'Create an event on behalf of an owner' })
  createEvent(
    @CurrentUser() actor: AuthUser,
    @Body() dto: SuperAdminCreateEventDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.createEvent(actor.id, dto, req.ip);
  }

  @Get('events/:eventId')
  @ApiOperation({ summary: 'Get full event details with functions, design, guests, RSVPs, travel, hospitality, settings, and activity' })
  getEvent(@Param('eventId') eventId: string) {
    return this.superAdmin.getEventDetails(eventId);
  }

  @Patch('events/:eventId')
  @ApiOperation({ summary: 'Update event details, settings, or explicitly transfer ownership' })
  updateEvent(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Body() dto: SuperAdminUpdateEventDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateEvent(actor.id, eventId, dto, req.ip);
  }

  @Post('events/:eventId/status')
  @ApiOperation({ summary: 'Publish, unpublish, archive, or moderate an event' })
  setEventStatus(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Body() dto: SuperAdminEventStatusDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.setEventStatus(actor.id, eventId, dto, req.ip);
  }

  @Delete('events/:eventId')
  @ApiOperation({ summary: 'Soft-delete an event' })
  deleteEvent(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.softDeleteEvent(actor.id, eventId, req.ip);
  }

  @Post('events/:eventId/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted event' })
  restoreEvent(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.restoreEvent(actor.id, eventId, req.ip);
  }

  @Post('events/:eventId/functions')
  @ApiOperation({ summary: 'Create an event function' })
  createFunction(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Body() dto: SuperAdminEventFunctionDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.upsertEventFunction(actor.id, eventId, dto, undefined, req.ip);
  }

  @Patch('events/:eventId/functions/:functionId')
  @ApiOperation({ summary: 'Update an event function' })
  updateFunction(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Body() dto: SuperAdminEventFunctionDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.upsertEventFunction(actor.id, eventId, dto, functionId, req.ip);
  }

  @Delete('events/:eventId/functions/:functionId')
  @ApiOperation({ summary: 'Delete an event function' })
  deleteFunction(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.deleteEventFunction(actor.id, eventId, functionId, req.ip);
  }

  @Patch('events/:eventId/design')
  @ApiOperation({ summary: 'Update event invitation design configuration' })
  updateDesign(
    @CurrentUser() actor: AuthUser,
    @Param('eventId') eventId: string,
    @Body() dto: SuperAdminUpdateDesignDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateEventDesign(actor.id, eventId, dto, req.ip);
  }

  // Invitations
  @Get('invitations')
  @ApiOperation({ summary: 'List issued guest invitations across all events' })
  listInvitations(@Query() query: SuperAdminInvitationsQueryDto) {
    return this.superAdmin.listInvitations(query);
  }

  @Post('invitations/:householdId/reissue')
  @ApiOperation({ summary: 'Regenerate invitation token and clear revocation' })
  reissueInvitation(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.reissueInvitation(actor.id, householdId, req.ip);
  }

  @Post('invitations/:householdId/revoke')
  @ApiOperation({ summary: 'Revoke invitation token' })
  revokeInvitation(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.revokeInvitation(actor.id, householdId, req.ip);
  }

  // Guests
  @Get('guests')
  @ApiOperation({ summary: 'List guest households and members across all events' })
  listGuests(@Query() query: SuperAdminInvitationsQueryDto) {
    return this.superAdmin.listGuests(query);
  }

  @Get('guests/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-guests.csv"')
  exportGuests(@Query('eventId') eventId?: string) {
    return this.superAdmin.exportGuestsCsv(eventId);
  }

  @Post('guests')
  @ApiOperation({ summary: 'Add a guest household to an event' })
  createGuest(
    @CurrentUser() actor: AuthUser,
    @Body() dto: SuperAdminCreateGuestDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.createGuest(actor.id, dto, req.ip);
  }

  @Patch('guests/:householdId')
  @ApiOperation({ summary: 'Update a guest household and its members' })
  updateGuest(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Body() dto: SuperAdminUpdateGuestDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateGuest(actor.id, householdId, dto, req.ip);
  }

  @Delete('guests/:householdId')
  @ApiOperation({ summary: 'Soft-delete a guest household' })
  deleteGuest(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.deleteGuest(actor.id, householdId, req.ip);
  }

  // RSVPs
  @Get('rsvps')
  @ApiOperation({ summary: 'List all RSVP responses across the platform' })
  listRsvps(@Query() query: SuperAdminRsvpsQueryDto) {
    return this.superAdmin.listRsvps(query);
  }

  @Get('rsvps/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-rsvps.csv"')
  exportRsvps(@Query('eventId') eventId?: string) {
    return this.superAdmin.exportRsvpsCsv(eventId);
  }

  @Patch('rsvps/:householdId')
  @ApiOperation({ summary: 'Create or update a household RSVP response' })
  updateRsvp(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Body() dto: SuperAdminUpdateRsvpDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateRsvp(actor.id, actor.fullName, householdId, dto, req.ip);
  }

  @Delete('rsvps/:householdId')
  @ApiOperation({ summary: 'Delete/reset an RSVP response back to pending' })
  deleteRsvp(
    @CurrentUser() actor: AuthUser,
    @Param('householdId') householdId: string,
    @Req() req: Request,
  ) {
    return this.superAdmin.deleteRsvp(actor.id, householdId, req.ip);
  }

  // Travel & Hospitality
  @Get('travel-hospitality')
  @ApiOperation({ summary: 'List travel and hospitality logistics across events' })
  listTravelHospitality(@Query() query: SuperAdminTravelQueryDto) {
    return this.superAdmin.listTravelHospitality(query);
  }

  // Audit Logs
  @Get('audit-logs')
  @ApiOperation({ summary: 'List platform-wide activity and audit logs' })
  listAuditLogs(@Query() query: SuperAdminAuditQueryDto) {
    return this.superAdmin.listAuditLogs(query);
  }

  // Platform Settings
  @Get('settings')
  @ApiOperation({ summary: 'Get platform settings, plans, templates, themes, and abuse reports' })
  getSettings() {
    return this.superAdmin.getPlatformSettings();
  }

  @Patch('settings/general')
  @ApiOperation({ summary: 'Update global platform key/value settings' })
  updateGeneralSettings(
    @CurrentUser() actor: AuthUser,
    @Body() dto: UpdatePlatformSettingsDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updatePlatformSettings(actor.id, dto.settings, req.ip);
  }

  @Patch('settings/plans/:tier')
  @ApiOperation({ summary: 'Update subscription tier quotas and feature flags' })
  updatePlanConfig(
    @CurrentUser() actor: AuthUser,
    @Param('tier') tier: PlanTier,
    @Body() dto: UpdatePlanConfigDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updatePlanConfig(actor.id, tier, dto, req.ip);
  }

  @Patch('settings/templates/:templateId')
  @ApiOperation({ summary: 'Activate or deactivate an event template' })
  toggleTemplate(
    @CurrentUser() actor: AuthUser,
    @Param('templateId') templateId: string,
    @Body() body: { isActive: boolean },
    @Req() req: Request,
  ) {
    return this.superAdmin.toggleTemplateActive(actor.id, templateId, Boolean(body.isActive), req.ip);
  }

  @Patch('settings/themes/:themeId')
  @ApiOperation({ summary: 'Activate, deactivate, or mark an invitation theme premium' })
  toggleTheme(
    @CurrentUser() actor: AuthUser,
    @Param('themeId') themeId: string,
    @Body() body: { isActive?: boolean; isPremium?: boolean },
    @Req() req: Request,
  ) {
    return this.superAdmin.toggleThemeActive(actor.id, themeId, body, req.ip);
  }

  @Patch('settings/abuse-reports/:reportId')
  @ApiOperation({ summary: 'Update abuse report moderation status' })
  updateAbuseReport(
    @CurrentUser() actor: AuthUser,
    @Param('reportId') reportId: string,
    @Body() dto: UpdateAbuseReportStatusDto,
    @Req() req: Request,
  ) {
    return this.superAdmin.updateAbuseReportStatus(actor.id, reportId, dto, req.ip);
  }

  @Get('contact-inquiries')
  @ApiOperation({ summary: 'List public contact inquiries submitted from /contact' })
  listContactInquiries(@Query('status') status?: string) {
    return this.superAdmin.listContactInquiries(status);
  }

  @Patch('contact-inquiries/:inquiryId')
  @ApiOperation({ summary: 'Update contact inquiry status (NEW, REVIEWED, RESOLVED)' })
  updateContactInquiry(
    @CurrentUser() actor: AuthUser,
    @Param('inquiryId') inquiryId: string,
    @Body() body: { status: string },
    @Req() req: Request,
  ) {
    return this.superAdmin.updateContactInquiryStatus(actor.id, inquiryId, body.status, req.ip);
  }

  @Get('leads')
  @ApiOperation({ summary: 'List structured leads with search, filters, attribution & summary' })
  listLeads(
    @Query('q') q?: string,
    @Query('leadType') leadType?: string,
    @Query('customerType') customerType?: string,
    @Query('leadStatus') leadStatus?: string,
    @Query('conversionStatus') conversionStatus?: string,
    @Query('assignedToUserId') assignedToUserId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.superAdmin.listLeads({
      q,
      leadType,
      customerType,
      leadStatus,
      conversionStatus,
      assignedToUserId,
      dateFrom,
      dateTo,
    });
  }

  @Get('leads/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="hamara-utsav-leads.csv"')
  @ApiOperation({ summary: 'Export filtered leads as CSV' })
  exportLeadsCsv(
    @Query('q') q?: string,
    @Query('leadType') leadType?: string,
    @Query('customerType') customerType?: string,
    @Query('leadStatus') leadStatus?: string,
    @Query('conversionStatus') conversionStatus?: string,
    @Query('assignedToUserId') assignedToUserId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.superAdmin.exportLeadsCsv({
      q,
      leadType,
      customerType,
      leadStatus,
      conversionStatus,
      assignedToUserId,
      dateFrom,
      dateTo,
    });
  }

  @Patch('leads/:leadId')
  @ApiOperation({ summary: 'Update lead status, conversion stage, assignee, or follow-up date' })
  updateLead(
    @CurrentUser() actor: AuthUser,
    @Param('leadId') leadId: string,
    @Body()
    body: {
      leadStatus?: string;
      conversionStatus?: string;
      assignedToUserId?: string | null;
      followUpAt?: string | null;
    },
    @Req() req: Request,
  ) {
    return this.superAdmin.updateLead(actor.id, leadId, body, req.ip);
  }

  @Post('leads/:leadId/notes')
  @ApiOperation({ summary: 'Append an internal follow-up note to a lead' })
  addLeadNote(
    @CurrentUser() actor: AuthUser,
    @Param('leadId') leadId: string,
    @Body() body: { body: string },
    @Req() req: Request,
  ) {
    return this.superAdmin.addLeadNote(actor.id, leadId, body.body, req.ip);
  }

  @Get('billing/overview')
  @ApiOperation({ summary: 'Get commercial billing ledger & gateway vs preview reconciliation' })
  getBillingOverview() {
    return this.superAdmin.getBillingOverview();
  }

  @Post('billing/transactions/:txId/refund')
  @ApiOperation({ summary: 'Record refund for a CAPTURED payment transaction' })
  refundBillingTransaction(
    @CurrentUser() actor: AuthUser,
    @Param('txId') txId: string,
    @Body() body: { refundAmountInr: number; reason: string },
  ) {
    return this.superAdmin.refundBillingTransaction(
      actor.id,
      txId,
      Number(body.refundAmountInr),
      String(body.reason || 'Admin refund'),
    );
  }

  @Post('billing/grant')
  @ApiOperation({ summary: 'Grant a plan subscription to a user (recorded as ADMIN_GRANT)' })
  grantPlan(
    @CurrentUser() actor: AuthUser,
    @Body() body: { userId: string; planCode: string; notes?: string },
    @Req() req: Request,
  ) {
    return this.superAdmin.grantUserPlan(actor.id, body.userId, body.planCode as any, body.notes, req.ip);
  }
}
