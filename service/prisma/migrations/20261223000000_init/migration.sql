-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "MenuType" AS ENUM ('ROUTE', 'LINK');

-- CreateEnum
CREATE TYPE "PermissionType" AS ENUM ('MENU', 'ACTION');

-- CreateEnum
CREATE TYPE "Rule" AS ENUM ('SUPER', 'VISITOUR', 'MANAGER');

-- CreateTable
CREATE TABLE "Menu" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "MenuType" NOT NULL DEFAULT 'ROUTE',
    "parentId" TEXT NOT NULL,
    "icon" TEXT,
    "link" TEXT,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "ctime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "utime" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Menu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rule_Config" (
    "rule" "Rule" NOT NULL,
    "data" TEXT NOT NULL,
    "type" "PermissionType" NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "sub" TEXT NOT NULL,
    "nickname" TEXT,
    "avatar" TEXT,
    "rule" "Rule" NOT NULL DEFAULT 'VISITOUR',
    "ctime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "utime" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Menu_title_type_parentId_key" ON "Menu"("title", "type", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "Rule_Config_rule_type_data_key" ON "Rule_Config"("rule", "type", "data");

-- CreateIndex
CREATE UNIQUE INDEX "User_issuer_sub_key" ON "User"("issuer", "sub");
