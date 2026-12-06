-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('FREE', 'PREMIUM', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "EventTypeSlug" AS ENUM ('WEDDING', 'BIRTHDAY', 'ANNIVERSARY', 'ENGAGEMENT', 'BABY_SHOWER', 'HOUSEWARMING', 'CORPORATE_EVENT', 'OTHER');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED', 'MODERATED');

-- CreateEnum
CREATE TYPE "EventMemberRole" AS ENUM ('OWNER', 'COLLABORATOR');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('NOT_SENT', 'SENT', 'OPENED', 'RESPONDED');

-- CreateEnum
CREATE TYPE "RsvpStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'MAYBE');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "GiftIntentType" AS ENUM ('INTERESTED', 'RESERVED', 'PLEDGED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'SMS', 'IN_APP');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'NOT_CONFIGURED');

-- CreateEnum
CREATE TYPE "AbuseReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "PlanConfig" (
    "id" UUID NOT NULL,
    "tier" "PlanTier" NOT NULL,
    "displayName" TEXT NOT NULL,
    "description" TEXT,
    "maxActiveEvents" INTEGER NOT NULL DEFAULT 2,
    "maxHouseholdsPerEvent" INTEGER NOT NULL DEFAULT 75,
    "maxCollaborators" INTEGER NOT NULL DEFAULT 1,
    "maxMediaStorageMb" INTEGER NOT NULL DEFAULT 50,
    "allowPremiumThemes" BOOLEAN NOT NULL DEFAULT false,
    "allowCustomSlug" BOOLEAN NOT NULL DEFAULT false,
    "allowAdvancedReports" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PlanConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "fullName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "PlatformRole" NOT NULL DEFAULT 'USER',
    "planTier" "PlanTier" NOT NULL DEFAULT 'FREE',
    "emailVerifiedAt" TIMESTAMPTZ(3),
    "phoneVerifiedAt" TIMESTAMPTZ(3),
    "verificationToken" TEXT,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "suspensionReason" TEXT,
    "lastLoginAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTemplate" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "eventType" "EventTypeSlug" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "defaultFunctions" JSONB NOT NULL DEFAULT '[]',
    "defaultCategories" JSONB NOT NULL DEFAULT '[]',
    "configSchema" JSONB NOT NULL DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "EventTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvitationTheme" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "EventTypeSlug" NOT NULL,
    "description" TEXT NOT NULL,
    "previewImageUrl" TEXT,
    "isPremium" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "defaultPalette" JSONB NOT NULL,
    "defaultFonts" JSONB NOT NULL,
    "layoutConfig" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "InvitationTheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "templateId" UUID,
    "eventType" "EventTypeSlug" NOT NULL DEFAULT 'WEDDING',
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "hostNames" TEXT NOT NULL,
    "honoreePrimaryName" TEXT,
    "honoreeSecondaryName" TEXT,
    "familyNames" TEXT,
    "description" TEXT,
    "startDate" TIMESTAMPTZ(3) NOT NULL,
    "endDate" TIMESTAMPTZ(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "city" TEXT,
    "primaryVenueName" TEXT,
    "coverImageUrl" TEXT,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "moderationReason" TEXT,
    "rsvpEnabled" BOOLEAN NOT NULL DEFAULT true,
    "rsvpDeadline" TIMESTAMPTZ(3),
    "rsvpReopenedUntil" TIMESTAMPTZ(3),
    "defaultMaxGuests" INTEGER NOT NULL DEFAULT 4,
    "allowAdultsChildren" BOOLEAN NOT NULL DEFAULT true,
    "attendeeNamesOptional" BOOLEAN NOT NULL DEFAULT true,
    "maybeResponseEnabled" BOOLEAN NOT NULL DEFAULT true,
    "travelNotes" TEXT,
    "guestContactPhone" TEXT,
    "guestContactEmail" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventMember" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "userId" UUID,
    "invitedEmail" TEXT NOT NULL,
    "role" "EventMemberRole" NOT NULL DEFAULT 'COLLABORATOR',
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "inviteStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "acceptedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "EventMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvitationDesign" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "themeId" UUID NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMPTZ(3),
    "headline" TEXT NOT NULL,
    "subheadline" TEXT,
    "invitationMessage" TEXT NOT NULL,
    "coupleOrHostNames" TEXT NOT NULL,
    "familyBlessings" TEXT,
    "customPalette" JSONB,
    "customFonts" JSONB,
    "coverImageUrl" TEXT,
    "galleryImageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "visibleSections" JSONB NOT NULL DEFAULT '{"hero":true,"story":true,"functions":true,"venue":true,"travel":true,"rsvp":true,"wishlist":true,"announcements":true,"contacts":true}',
    "draftPayload" JSONB,
    "publishedSnapshot" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "InvitationDesign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venue" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT DEFAULT 'India',
    "googleMapsUrl" TEXT,
    "landmark" TEXT,
    "parkingNotes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Venue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventFunction" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "venueId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "functionDate" TIMESTAMPTZ(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "venueName" TEXT,
    "address" TEXT,
    "googleMapsUrl" TEXT,
    "dressCode" TEXT,
    "imageUrl" TEXT,
    "audienceGroups" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "publishedNotes" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "EventFunction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestHousehold" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "householdName" TEXT NOT NULL,
    "primaryContactName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "familySide" TEXT,
    "guestGroup" TEXT NOT NULL DEFAULT 'Friends',
    "maxAttendees" INTEGER NOT NULL DEFAULT 2,
    "internalNotes" TEXT,
    "invitationStatus" "InvitationStatus" NOT NULL DEFAULT 'NOT_SENT',
    "tokenHash" TEXT,
    "encryptedToken" TEXT,
    "tokenIssuedAt" TIMESTAMPTZ(3),
    "tokenExpiresAt" TIMESTAMPTZ(3),
    "tokenRevokedAt" TIMESTAMPTZ(3),
    "firstOpenedAt" TIMESTAMPTZ(3),
    "lastOpenedAt" TIMESTAMPTZ(3),
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT true,
    "emailConsent" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "GuestHousehold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestMember" (
    "id" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "isChild" BOOLEAN NOT NULL DEFAULT false,
    "ageGroup" TEXT NOT NULL DEFAULT 'ADULT',
    "dietaryNotes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "GuestMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvitationDelivery" (
    "id" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
    "recipient" TEXT,
    "providerRef" TEXT,
    "errorMessage" TEXT,
    "dispatchedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvitationDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RSVP" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "status" "RsvpStatus" NOT NULL DEFAULT 'PENDING',
    "adultsCount" INTEGER NOT NULL DEFAULT 0,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "attendeeNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "guestMessage" TEXT,
    "submittedByGuest" BOOLEAN NOT NULL DEFAULT false,
    "lastModifiedBy" TEXT,
    "respondedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RSVP_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FunctionRSVP" (
    "id" UUID NOT NULL,
    "rsvpId" UUID NOT NULL,
    "functionId" UUID NOT NULL,
    "attending" BOOLEAN NOT NULL DEFAULT true,
    "adultsCount" INTEGER NOT NULL DEFAULT 0,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FunctionRSVP_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningCategory" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanningCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningTask" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "categoryId" UUID,
    "functionId" UUID,
    "assignedUserId" UUID,
    "createdById" UUID,
    "assignedName" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" TIMESTAMPTZ(3),
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "privateNotes" TEXT,
    "completedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "PlanningTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftItem" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Custom',
    "targetAmount" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "externalUrl" TEXT,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "allowMultiplePledges" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "GiftItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftIntent" (
    "id" UUID NOT NULL,
    "giftItemId" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "intentType" "GiftIntentType" NOT NULL,
    "pledgeAmount" DECIMAL(12,2),
    "note" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "GiftIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL,
    "eventId" UUID,
    "userId" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "publicUrl" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'general',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "eventId" UUID,
    "householdId" UUID,
    "channel" "NotificationChannel" NOT NULL,
    "templateKey" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT,
    "bodyPreview" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'QUEUED',
    "provider" TEXT NOT NULL DEFAULT 'console',
    "providerRef" TEXT,
    "errorMessage" TEXT,
    "sentAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorUserId" UUID,
    "eventId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "ipAddress" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AbuseReport" (
    "id" UUID NOT NULL,
    "eventId" UUID,
    "reporterId" UUID,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" "AbuseReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "resolvedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AbuseReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlanConfig_tier_key" ON "PlanConfig"("tier");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_deletedAt_idx" ON "User"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventTemplate_slug_key" ON "EventTemplate"("slug");

-- CreateIndex
CREATE INDEX "EventTemplate_eventType_isActive_idx" ON "EventTemplate"("eventType", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "InvitationTheme_slug_key" ON "InvitationTheme"("slug");

-- CreateIndex
CREATE INDEX "InvitationTheme_category_isActive_idx" ON "InvitationTheme"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_ownerId_deletedAt_idx" ON "Event"("ownerId", "deletedAt");

-- CreateIndex
CREATE INDEX "Event_status_deletedAt_idx" ON "Event"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "Event_eventType_idx" ON "Event"("eventType");

-- CreateIndex
CREATE INDEX "EventMember_userId_idx" ON "EventMember"("userId");

-- CreateIndex
CREATE INDEX "EventMember_eventId_idx" ON "EventMember"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "EventMember_eventId_invitedEmail_key" ON "EventMember"("eventId", "invitedEmail");

-- CreateIndex
CREATE UNIQUE INDEX "InvitationDesign_eventId_key" ON "InvitationDesign"("eventId");

-- CreateIndex
CREATE INDEX "InvitationDesign_themeId_idx" ON "InvitationDesign"("themeId");

-- CreateIndex
CREATE INDEX "Venue_eventId_deletedAt_idx" ON "Venue"("eventId", "deletedAt");

-- CreateIndex
CREATE INDEX "EventFunction_eventId_functionDate_deletedAt_idx" ON "EventFunction"("eventId", "functionDate", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GuestHousehold_tokenHash_key" ON "GuestHousehold"("tokenHash");

-- CreateIndex
CREATE INDEX "GuestHousehold_eventId_deletedAt_idx" ON "GuestHousehold"("eventId", "deletedAt");

-- CreateIndex
CREATE INDEX "GuestHousehold_eventId_guestGroup_idx" ON "GuestHousehold"("eventId", "guestGroup");

-- CreateIndex
CREATE INDEX "GuestHousehold_eventId_phone_idx" ON "GuestHousehold"("eventId", "phone");

-- CreateIndex
CREATE INDEX "GuestHousehold_eventId_email_idx" ON "GuestHousehold"("eventId", "email");

-- CreateIndex
CREATE INDEX "GuestMember_householdId_idx" ON "GuestMember"("householdId");

-- CreateIndex
CREATE INDEX "InvitationDelivery_householdId_idx" ON "InvitationDelivery"("householdId");

-- CreateIndex
CREATE UNIQUE INDEX "RSVP_householdId_key" ON "RSVP"("householdId");

-- CreateIndex
CREATE INDEX "RSVP_eventId_status_idx" ON "RSVP"("eventId", "status");

-- CreateIndex
CREATE INDEX "FunctionRSVP_functionId_idx" ON "FunctionRSVP"("functionId");

-- CreateIndex
CREATE UNIQUE INDEX "FunctionRSVP_rsvpId_functionId_key" ON "FunctionRSVP"("rsvpId", "functionId");

-- CreateIndex
CREATE INDEX "PlanningCategory_eventId_idx" ON "PlanningCategory"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "PlanningCategory_eventId_name_key" ON "PlanningCategory"("eventId", "name");

-- CreateIndex
CREATE INDEX "PlanningTask_eventId_status_deletedAt_idx" ON "PlanningTask"("eventId", "status", "deletedAt");

-- CreateIndex
CREATE INDEX "PlanningTask_eventId_dueDate_idx" ON "PlanningTask"("eventId", "dueDate");

-- CreateIndex
CREATE INDEX "GiftItem_eventId_isVisible_deletedAt_idx" ON "GiftItem"("eventId", "isVisible", "deletedAt");

-- CreateIndex
CREATE INDEX "GiftIntent_giftItemId_intentType_idx" ON "GiftIntent"("giftItemId", "intentType");

-- CreateIndex
CREATE UNIQUE INDEX "GiftIntent_giftItemId_householdId_key" ON "GiftIntent"("giftItemId", "householdId");

-- CreateIndex
CREATE INDEX "Announcement_eventId_isPublished_deletedAt_idx" ON "Announcement"("eventId", "isPublished", "deletedAt");

-- CreateIndex
CREATE INDEX "MediaAsset_eventId_deletedAt_idx" ON "MediaAsset"("eventId", "deletedAt");

-- CreateIndex
CREATE INDEX "MediaAsset_userId_idx" ON "MediaAsset"("userId");

-- CreateIndex
CREATE INDEX "Notification_eventId_createdAt_idx" ON "Notification"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_status_idx" ON "Notification"("status");

-- CreateIndex
CREATE INDEX "AuditLog_eventId_createdAt_idx" ON "AuditLog"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "AbuseReport_status_createdAt_idx" ON "AbuseReport"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "EventTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventMember" ADD CONSTRAINT "EventMember_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventMember" ADD CONSTRAINT "EventMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvitationDesign" ADD CONSTRAINT "InvitationDesign_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvitationDesign" ADD CONSTRAINT "InvitationDesign_themeId_fkey" FOREIGN KEY ("themeId") REFERENCES "InvitationTheme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venue" ADD CONSTRAINT "Venue_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventFunction" ADD CONSTRAINT "EventFunction_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventFunction" ADD CONSTRAINT "EventFunction_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestHousehold" ADD CONSTRAINT "GuestHousehold_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestMember" ADD CONSTRAINT "GuestMember_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "GuestHousehold"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvitationDelivery" ADD CONSTRAINT "InvitationDelivery_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "GuestHousehold"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RSVP" ADD CONSTRAINT "RSVP_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RSVP" ADD CONSTRAINT "RSVP_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "GuestHousehold"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunctionRSVP" ADD CONSTRAINT "FunctionRSVP_rsvpId_fkey" FOREIGN KEY ("rsvpId") REFERENCES "RSVP"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunctionRSVP" ADD CONSTRAINT "FunctionRSVP_functionId_fkey" FOREIGN KEY ("functionId") REFERENCES "EventFunction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningCategory" ADD CONSTRAINT "PlanningCategory_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningTask" ADD CONSTRAINT "PlanningTask_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningTask" ADD CONSTRAINT "PlanningTask_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PlanningCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningTask" ADD CONSTRAINT "PlanningTask_functionId_fkey" FOREIGN KEY ("functionId") REFERENCES "EventFunction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningTask" ADD CONSTRAINT "PlanningTask_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningTask" ADD CONSTRAINT "PlanningTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftItem" ADD CONSTRAINT "GiftItem_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftIntent" ADD CONSTRAINT "GiftIntent_giftItemId_fkey" FOREIGN KEY ("giftItemId") REFERENCES "GiftItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftIntent" ADD CONSTRAINT "GiftIntent_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "GuestHousehold"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "GuestHousehold"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbuseReport" ADD CONSTRAINT "AbuseReport_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbuseReport" ADD CONSTRAINT "AbuseReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
