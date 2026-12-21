-- CreateEnum
CREATE TYPE "DuaCategoryKind" AS ENUM ('GENERAL', 'MORNING', 'EVENING', 'AFTER_SALAH');

-- CreateTable
CREATE TABLE "dua_categories" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "nameUrdu" TEXT,
    "slug" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'book-outline',
    "kind" "DuaCategoryKind" NOT NULL DEFAULT 'GENERAL',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dua_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "duas" (
    "id" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "titleUrdu" TEXT,
    "arabic" TEXT NOT NULL,
    "transliteration" TEXT,
    "translationUrdu" TEXT,
    "translationEnglish" TEXT,
    "reference" TEXT,
    "virtue" TEXT,
    "repeatCount" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "featuredOn" DATE,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "duas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dua_favorites" (
    "userId" UUID NOT NULL,
    "duaId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dua_favorites_pkey" PRIMARY KEY ("userId","duaId")
);

-- CreateIndex
CREATE UNIQUE INDEX "dua_categories_name_key" ON "dua_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "dua_categories_slug_key" ON "dua_categories"("slug");

-- CreateIndex
CREATE INDEX "duas_categoryId_isPublished_idx" ON "duas"("categoryId", "isPublished");

-- CreateIndex
CREATE INDEX "duas_featuredOn_idx" ON "duas"("featuredOn");

-- CreateIndex
CREATE INDEX "dua_favorites_duaId_idx" ON "dua_favorites"("duaId");

-- AddForeignKey
ALTER TABLE "duas" ADD CONSTRAINT "duas_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "dua_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dua_favorites" ADD CONSTRAINT "dua_favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dua_favorites" ADD CONSTRAINT "dua_favorites_duaId_fkey" FOREIGN KEY ("duaId") REFERENCES "duas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
