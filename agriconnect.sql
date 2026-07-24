-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: agriconnect
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `booking_status_history`
--

DROP TABLE IF EXISTS `booking_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_status_history` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `booking_id` char(36) NOT NULL,
  `previous_status` enum('PENDING','ACCEPTED','REJECTED','CANCELLED','COMPLETED','NO_SHOW') DEFAULT NULL,
  `current_status` enum('PENDING','ACCEPTED','REJECTED','CANCELLED','COMPLETED','NO_SHOW') NOT NULL,
  `changed_by_role` enum('USER','OWNER','ADMIN','SYSTEM') NOT NULL,
  `changed_by_user_id` char(36) DEFAULT NULL,
  `reason_code` enum('OWNER_UNAVAILABLE','USER_CANCELLED','WEATHER','EQUIPMENT_BREAKDOWN','PAYMENT_FAILED','OTHER') DEFAULT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_booking_status_history_booking` (`booking_id`),
  KEY `idx_booking_status_history_user` (`changed_by_user_id`),
  CONSTRAINT `fk_booking_status_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_booking_status_user` FOREIGN KEY (`changed_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_status_history`
--

LOCK TABLES `booking_status_history` WRITE;
/*!40000 ALTER TABLE `booking_status_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `booking_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `booking_code` varchar(20) NOT NULL,
  `user_id` char(36) NOT NULL,
  `equipment_id` char(36) NOT NULL,
  `service_id` char(36) NOT NULL,
  `equipment_pricing_id` char(36) NOT NULL,
  `booking_start` datetime NOT NULL,
  `booking_end` datetime NOT NULL,
  `booked_price` decimal(10,2) NOT NULL,
  `pricing_unit` enum('PER_ACRE','PER_TRIP','FIXED') NOT NULL,
  `booking_status` enum('PENDING','ACCEPTED','REJECTED','CANCELLED','COMPLETED','NO_SHOW') NOT NULL DEFAULT 'PENDING',
  `operator_selected` tinyint(1) NOT NULL DEFAULT '0',
  `operator_charge` decimal(10,2) NOT NULL DEFAULT '0.00',
  `booking_note` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_code` (`booking_code`),
  KEY `fk_booking_service` (`service_id`),
  KEY `fk_booking_pricing` (`equipment_pricing_id`),
  KEY `idx_booking_user` (`user_id`),
  KEY `idx_booking_equipment` (`equipment_id`),
  KEY `idx_booking_status` (`booking_status`),
  CONSTRAINT `fk_booking_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`),
  CONSTRAINT `fk_booking_pricing` FOREIGN KEY (`equipment_pricing_id`) REFERENCES `equipment_pricing` (`id`),
  CONSTRAINT `fk_booking_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`),
  CONSTRAINT `fk_booking_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `chk_booking_datetime` CHECK ((`booking_end` >= `booking_start`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart`
--

DROP TABLE IF EXISTS `cart`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart` (
  `cart_id` int NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL COMMENT 'Buyer who owns this cart',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`cart_id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_cart_user` (`user_id`),
  CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart`
--

LOCK TABLES `cart` WRITE;
/*!40000 ALTER TABLE `cart` DISABLE KEYS */;
/*!40000 ALTER TABLE `cart` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `cart_item_id` int NOT NULL AUTO_INCREMENT,
  `cart_id` int NOT NULL COMMENT 'Shopping cart',
  `product_id` int NOT NULL COMMENT 'Selected product',
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price` decimal(10,2) NOT NULL COMMENT 'Product price when added to cart',
  `total_price` decimal(10,2) NOT NULL COMMENT 'quantity × unit_price',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`cart_item_id`),
  UNIQUE KEY `uq_cart_product` (`cart_id`,`product_id`),
  KEY `idx_cart_items_product` (`product_id`),
  CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `cart` (`cart_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `cart_items_chk_1` CHECK ((`quantity` > 0)),
  CONSTRAINT `cart_items_chk_2` CHECK ((`unit_price` >= 0)),
  CONSTRAINT `cart_items_chk_3` CHECK ((`total_price` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conversation_participants`
--

DROP TABLE IF EXISTS `conversation_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conversation_participants` (
  `participant_id` int NOT NULL AUTO_INCREMENT,
  `conversation_id` int NOT NULL COMMENT 'Associated conversation',
  `user_id` char(36) NOT NULL COMMENT 'Participant user',
  `participant_role` enum('MEMBER','ADMIN') NOT NULL DEFAULT 'MEMBER' COMMENT 'Role in the conversation',
  `joined_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'When the user joined',
  `left_at` datetime DEFAULT NULL COMMENT 'When the user left the conversation',
  `last_read_message_id` int DEFAULT NULL COMMENT 'Last message read by this participant',
  `is_muted` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Whether notifications are muted',
  `is_archived` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Whether conversation is archived',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`participant_id`),
  UNIQUE KEY `uq_conversation_user` (`conversation_id`,`user_id`),
  KEY `fk_cp_user` (`user_id`),
  KEY `idx_cp_archived` (`is_archived`),
  KEY `fk_cp_last_read_message` (`last_read_message_id`),
  CONSTRAINT `fk_cp_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`conversation_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cp_last_read_message` FOREIGN KEY (`last_read_message_id`) REFERENCES `messages` (`message_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_cp_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversation_participants`
--

LOCK TABLES `conversation_participants` WRITE;
/*!40000 ALTER TABLE `conversation_participants` DISABLE KEYS */;
/*!40000 ALTER TABLE `conversation_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conversations`
--

DROP TABLE IF EXISTS `conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conversations` (
  `conversation_id` int NOT NULL AUTO_INCREMENT,
  `conversation_type` enum('DIRECT','GROUP') NOT NULL DEFAULT 'DIRECT' COMMENT 'Type of conversation',
  `title` varchar(150) DEFAULT NULL COMMENT 'Group name (NULL for direct conversations)',
  `created_by` char(36) NOT NULL COMMENT 'User who created the conversation',
  `last_message_at` datetime DEFAULT NULL COMMENT 'Timestamp of the latest message',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'Conversation status',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_message_id` int DEFAULT NULL,
  PRIMARY KEY (`conversation_id`),
  KEY `fk_conversation_created_by` (`created_by`),
  KEY `idx_conversation_active` (`is_active`),
  CONSTRAINT `fk_conversation_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversations`
--

LOCK TABLES `conversations` WRITE;
/*!40000 ALTER TABLE `conversations` DISABLE KEYS */;
/*!40000 ALTER TABLE `conversations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `crop_categories`
--

DROP TABLE IF EXISTS `crop_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `crop_categories` (
  `category_id` int NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) NOT NULL COMMENT 'Name of the crop category',
  `description` varchar(255) DEFAULT NULL COMMENT 'Description of the category',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'Whether the category is active',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_name` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `crop_categories`
--

LOCK TABLES `crop_categories` WRITE;
/*!40000 ALTER TABLE `crop_categories` DISABLE KEYS */;
INSERT INTO `crop_categories` VALUES (1,'Grains','Wheat, Rice, Maize, Barley',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(2,'Pulses','Tur, Gram, Moong, Urad',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(3,'Oil Seeds','Soybean, Groundnut, Mustard, Sunflower',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(4,'Cash Crops','Cotton, Sugarcane, Tobacco',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(5,'Vegetables','Tomato, Onion, Potato, Brinjal',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(6,'Fruits','Mango, Banana, Orange, Grapes',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(7,'Spices','Turmeric, Chilli, Coriander, Cumin',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(8,'Flowers','Rose, Marigold, Jasmine',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(9,'Medicinal Crops','Aloe Vera, Ashwagandha, Tulsi',1,'2026-07-24 03:33:50','2026-07-24 03:33:50'),(10,'Organic Crops','Certified Organic Produce',1,'2026-07-24 03:33:50','2026-07-24 03:33:50');
/*!40000 ALTER TABLE `crop_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `crop_inquiries`
--

DROP TABLE IF EXISTS `crop_inquiries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `crop_inquiries` (
  `inquiry_id` int NOT NULL AUTO_INCREMENT,
  `listing_id` int NOT NULL COMMENT 'Associated crop listing',
  `buyer_id` char(36) NOT NULL COMMENT 'Buyer who is interested in the crop',
  `requested_quantity` decimal(10,2) NOT NULL COMMENT 'Quantity requested by the buyer',
  `inquiry_status` enum('PENDING','INSPECTION_SCHEDULED','INSPECTED','CANCELLED','COMPLETED') NOT NULL DEFAULT 'PENDING' COMMENT 'Current inquiry status',
  `buyer_message` text COMMENT 'Message from the buyer',
  `farmer_response` text COMMENT 'Response from the farmer',
  `inspection_date` datetime DEFAULT NULL COMMENT 'Scheduled inspection date and time',
  `inspection_notes` text COMMENT 'Remarks after inspection',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`inquiry_id`),
  KEY `fk_crop_inquiry_listing` (`listing_id`),
  KEY `fk_crop_inquiry_buyer` (`buyer_id`),
  KEY `idx_crop_inquiry_status` (`inquiry_status`),
  CONSTRAINT `fk_crop_inquiry_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_crop_inquiry_listing` FOREIGN KEY (`listing_id`) REFERENCES `crop_listings` (`listing_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `crop_inquiries_chk_1` CHECK ((`requested_quantity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `crop_inquiries`
--

LOCK TABLES `crop_inquiries` WRITE;
/*!40000 ALTER TABLE `crop_inquiries` DISABLE KEYS */;
/*!40000 ALTER TABLE `crop_inquiries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `crop_listings`
--

DROP TABLE IF EXISTS `crop_listings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `crop_listings` (
  `listing_id` int NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL COMMENT 'Farmer who created the listing',
  `category_id` int NOT NULL COMMENT 'Crop category',
  `crop_name` varchar(100) NOT NULL COMMENT 'Name of the crop',
  `description` text COMMENT 'Additional information about the crop',
  `quantity` decimal(10,2) NOT NULL COMMENT 'Total available quantity',
  `minimum_order_quantity` decimal(10,2) NOT NULL DEFAULT '1.00' COMMENT 'Minimum quantity a buyer can purchase',
  `unit` enum('KG','QUINTAL','TON') NOT NULL COMMENT 'Measurement unit',
  `price_per_unit` decimal(10,2) NOT NULL COMMENT 'Farmer expected selling price per unit',
  `market_price` decimal(10,2) DEFAULT NULL COMMENT 'Current average market price for comparison',
  `is_negotiable` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'Whether the price is negotiable',
  `quality_grade` enum('A','B','C') NOT NULL COMMENT 'Crop quality grade',
  `harvest_date` date NOT NULL COMMENT 'Date of harvesting',
  `moisture_percentage` decimal(5,2) DEFAULT NULL COMMENT 'Moisture percentage of the crop',
  `inspection_preference` enum('FARM_VISIT','SAMPLE','BOTH','NONE') NOT NULL DEFAULT 'FARM_VISIT' COMMENT 'Buyer inspection preference',
  `village_city` varchar(100) NOT NULL COMMENT 'Village or City',
  `taluka` varchar(100) NOT NULL COMMENT 'Taluka',
  `district` varchar(100) NOT NULL COMMENT 'District',
  `state` varchar(100) NOT NULL COMMENT 'State',
  `pincode` varchar(10) NOT NULL COMMENT 'Postal Code',
  `listing_status` enum('AVAILABLE','UNAVAILABLE','SOLD') NOT NULL DEFAULT 'AVAILABLE' COMMENT 'Current listing status',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`listing_id`),
  KEY `fk_crop_listing_user` (`user_id`),
  KEY `fk_crop_listing_category` (`category_id`),
  KEY `idx_crop_listing_pincode` (`pincode`),
  CONSTRAINT `fk_crop_listing_category` FOREIGN KEY (`category_id`) REFERENCES `crop_categories` (`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_crop_listing_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `crop_listings_chk_1` CHECK ((`quantity` > 0)),
  CONSTRAINT `crop_listings_chk_2` CHECK ((`minimum_order_quantity` > 0)),
  CONSTRAINT `crop_listings_chk_3` CHECK ((`price_per_unit` > 0)),
  CONSTRAINT `crop_listings_chk_4` CHECK ((`market_price` >= 0)),
  CONSTRAINT `crop_listings_chk_5` CHECK ((`moisture_percentage` between 0 and 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `crop_listings`
--

LOCK TABLES `crop_listings` WRITE;
/*!40000 ALTER TABLE `crop_listings` DISABLE KEYS */;
/*!40000 ALTER TABLE `crop_listings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `crop_media`
--

DROP TABLE IF EXISTS `crop_media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `crop_media` (
  `media_id` int NOT NULL AUTO_INCREMENT,
  `listing_id` int NOT NULL COMMENT 'Associated crop listing',
  `media_type` enum('IMAGE','VIDEO') NOT NULL COMMENT 'Type of media',
  `media_url` varchar(500) NOT NULL COMMENT 'Path or URL of the uploaded media',
  `is_primary` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Primary display image',
  `display_order` int NOT NULL DEFAULT '1' COMMENT 'Display sequence',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`media_id`),
  KEY `fk_crop_media_listing` (`listing_id`),
  KEY `idx_crop_media_type` (`media_type`),
  CONSTRAINT `fk_crop_media_listing` FOREIGN KEY (`listing_id`) REFERENCES `crop_listings` (`listing_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `crop_media`
--

LOCK TABLES `crop_media` WRITE;
/*!40000 ALTER TABLE `crop_media` DISABLE KEYS */;
/*!40000 ALTER TABLE `crop_media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `crop_transactions`
--

DROP TABLE IF EXISTS `crop_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `crop_transactions` (
  `transaction_id` int NOT NULL AUTO_INCREMENT,
  `inquiry_id` int NOT NULL COMMENT 'Related crop inquiry',
  `listing_id` int NOT NULL COMMENT 'Associated crop listing',
  `buyer_id` char(36) NOT NULL COMMENT 'Buyer who purchased the crop',
  `farmer_id` char(36) NOT NULL COMMENT 'Farmer (Seller) at the time of transaction',
  `final_price_per_unit` decimal(10,2) NOT NULL COMMENT 'Final negotiated price per unit',
  `final_quantity` decimal(10,2) NOT NULL COMMENT 'Final agreed quantity',
  `total_amount` decimal(12,2) NOT NULL COMMENT 'Final transaction amount',
  `payment_method` enum('CASH','UPI','BANK_TRANSFER','CARD','OTHER') NOT NULL COMMENT 'Payment method used',
  `payment_status` enum('PENDING','PARTIALLY_PAID','PAID','FAILED') NOT NULL DEFAULT 'PENDING' COMMENT 'Current payment status',
  `transaction_status` enum('PENDING','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING' COMMENT 'Overall transaction status',
  `transaction_date` datetime DEFAULT CURRENT_TIMESTAMP COMMENT 'Date and time of transaction',
  `notes` text COMMENT 'Additional transaction remarks',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`transaction_id`),
  KEY `fk_crop_transaction_inquiry` (`inquiry_id`),
  KEY `fk_crop_transaction_listing` (`listing_id`),
  KEY `fk_crop_transaction_buyer` (`buyer_id`),
  KEY `fk_crop_transaction_farmer` (`farmer_id`),
  KEY `idx_crop_transaction_date` (`transaction_date`),
  CONSTRAINT `fk_crop_transaction_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_crop_transaction_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_crop_transaction_inquiry` FOREIGN KEY (`inquiry_id`) REFERENCES `crop_inquiries` (`inquiry_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_crop_transaction_listing` FOREIGN KEY (`listing_id`) REFERENCES `crop_listings` (`listing_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `crop_transactions_chk_1` CHECK ((`final_price_per_unit` > 0)),
  CONSTRAINT `crop_transactions_chk_2` CHECK ((`final_quantity` > 0)),
  CONSTRAINT `crop_transactions_chk_3` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `crop_transactions`
--

LOCK TABLES `crop_transactions` WRITE;
/*!40000 ALTER TABLE `crop_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `crop_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_addresses`
--

DROP TABLE IF EXISTS `delivery_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_addresses` (
  `address_id` int NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL COMMENT 'Owner of the address',
  `address_type` enum('HOME','FARM','OFFICE','OTHER') NOT NULL DEFAULT 'HOME',
  `full_name` varchar(100) NOT NULL,
  `mobile_number` varchar(15) NOT NULL,
  `address_line1` varchar(255) NOT NULL,
  `address_line2` varchar(255) DEFAULT NULL,
  `village_city` varchar(100) NOT NULL,
  `taluka` varchar(100) DEFAULT NULL,
  `district` varchar(100) NOT NULL,
  `state` varchar(100) NOT NULL,
  `pincode` varchar(10) NOT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'India',
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`address_id`),
  KEY `fk_delivery_address_user` (`user_id`),
  KEY `idx_delivery_default` (`is_default`),
  CONSTRAINT `fk_delivery_address_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_addresses`
--

LOCK TABLES `delivery_addresses` WRITE;
/*!40000 ALTER TABLE `delivery_addresses` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `disputes`
--

DROP TABLE IF EXISTS `disputes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `disputes` (
  `dispute_id` int NOT NULL AUTO_INCREMENT,
  `raised_by` char(36) NOT NULL COMMENT 'User who raised the dispute',
  `against_user_id` char(36) NOT NULL COMMENT 'User against whom the dispute is raised',
  `dispute_type` enum('BOOKING','ORDER','PAYMENT','REFUND','SERVICE','EQUIPMENT','CROP_TRANSACTION','OTHER') NOT NULL COMMENT 'Type of dispute',
  `reference_id` int NOT NULL COMMENT 'Related record ID',
  `dispute_title` varchar(255) NOT NULL COMMENT 'Short title of the dispute',
  `dispute_description` text NOT NULL COMMENT 'Detailed explanation of the dispute',
  `evidence_url` varchar(500) DEFAULT NULL COMMENT 'Supporting document or image URL',
  `dispute_status` enum('OPEN','UNDER_REVIEW','RESOLVED','REJECTED','CLOSED') NOT NULL DEFAULT 'OPEN' COMMENT 'Current dispute status',
  `priority` enum('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL DEFAULT 'MEDIUM' COMMENT 'Priority of the dispute',
  `assigned_admin` char(36) DEFAULT NULL COMMENT 'Administrator handling the dispute',
  `resolution_type` enum('REFUND','REPLACEMENT','WARNING','ACCOUNT_SUSPENSION','NO_ACTION','OTHER') DEFAULT NULL COMMENT 'Type of resolution',
  `resolution` text COMMENT 'Final resolution details',
  `resolved_at` datetime DEFAULT NULL COMMENT 'Date and time when dispute was resolved',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`dispute_id`),
  KEY `fk_dispute_raised_by` (`raised_by`),
  KEY `fk_dispute_against_user` (`against_user_id`),
  KEY `fk_dispute_admin` (`assigned_admin`),
  KEY `idx_dispute_created` (`created_at`),
  CONSTRAINT `fk_dispute_admin` FOREIGN KEY (`assigned_admin`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_dispute_against_user` FOREIGN KEY (`against_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_dispute_raised_by` FOREIGN KEY (`raised_by`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `disputes`
--

LOCK TABLES `disputes` WRITE;
/*!40000 ALTER TABLE `disputes` DISABLE KEYS */;
/*!40000 ALTER TABLE `disputes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `document_types`
--

DROP TABLE IF EXISTS `document_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `document_types` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `document_name` varchar(100) NOT NULL,
  `document_code` varchar(50) NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `document_name` (`document_name`),
  UNIQUE KEY `document_code` (`document_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document_types`
--

LOCK TABLES `document_types` WRITE;
/*!40000 ALTER TABLE `document_types` DISABLE KEYS */;
INSERT INTO `document_types` VALUES ('d57b3932-85d1-11f1-bc8b-1091d1ed7b86','Aadhaar Card','AADHAAR','Government-issued Aadhaar identity card',1,'2026-07-22 13:32:50','2026-07-22 13:32:50'),('d57d4ecd-85d1-11f1-bc8b-1091d1ed7b86','PAN Card','PAN','Permanent Account Number',1,'2026-07-22 13:32:50','2026-07-22 13:32:50'),('d57d5822-85d1-11f1-bc8b-1091d1ed7b86','Driving License','DRIVING_LICENSE','Government-issued driving license',1,'2026-07-22 13:32:50','2026-07-22 13:32:50'),('d57d5a3a-85d1-11f1-bc8b-1091d1ed7b86','Farmer Certificate','FARMER_CERTIFICATE','Certificate proving farmer status',1,'2026-07-22 13:32:50','2026-07-22 13:32:50'),('d57d5c29-85d1-11f1-bc8b-1091d1ed7b86','Land Ownership Certificate','LAND_OWNERSHIP','Proof of land ownership',1,'2026-07-22 13:32:50','2026-07-22 13:32:50');
/*!40000 ALTER TABLE `document_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment`
--

DROP TABLE IF EXISTS `equipment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `equipment_code` varchar(20) NOT NULL,
  `owner_id` char(36) NOT NULL,
  `category_id` char(36) NOT NULL,
  `equipment_name` varchar(150) NOT NULL,
  `brand_name` varchar(100) NOT NULL,
  `description` text,
  `operator_requirement` enum('WITH_OPERATOR_ONLY','WITHOUT_OPERATOR_ONLY','OPTIONAL') NOT NULL DEFAULT 'OPTIONAL',
  `operator_charge` decimal(10,2) DEFAULT NULL,
  `operator_charge_unit` enum('PER_HOUR','PER_DAY','FIXED') DEFAULT NULL,
  `status` enum('AVAILABLE','BOOKED','MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `equipment_code` (`equipment_code`),
  KEY `idx_equipment_owner` (`owner_id`),
  KEY `idx_equipment_category` (`category_id`),
  KEY `idx_equipment_status` (`status`),
  CONSTRAINT `fk_equipment_category` FOREIGN KEY (`category_id`) REFERENCES `equipment_categories` (`id`),
  CONSTRAINT `fk_equipment_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment`
--

LOCK TABLES `equipment` WRITE;
/*!40000 ALTER TABLE `equipment` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment_availability`
--

DROP TABLE IF EXISTS `equipment_availability`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_availability` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `equipment_id` char(36) NOT NULL,
  `available_from` datetime NOT NULL,
  `available_to` datetime NOT NULL,
  `status` enum('AVAILABLE','BOOKED','MAINTENANCE','TEMPORARILY_UNAVAILABLE','CANCELLED') NOT NULL DEFAULT 'AVAILABLE',
  `reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_equipment_availability_equipment` (`equipment_id`),
  KEY `idx_equipment_availability_status` (`status`),
  CONSTRAINT `fk_equipment_availability_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`),
  CONSTRAINT `chk_availability_dates` CHECK ((`available_to` >= `available_from`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment_availability`
--

LOCK TABLES `equipment_availability` WRITE;
/*!40000 ALTER TABLE `equipment_availability` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment_availability` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment_categories`
--

DROP TABLE IF EXISTS `equipment_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_categories` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `category_name` varchar(100) NOT NULL,
  `category_code` varchar(50) NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `category_name` (`category_name`),
  UNIQUE KEY `category_code` (`category_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment_categories`
--

LOCK TABLES `equipment_categories` WRITE;
/*!40000 ALTER TABLE `equipment_categories` DISABLE KEYS */;
INSERT INTO `equipment_categories` VALUES ('66fc16b1-8660-11f1-bc8b-1091d1ed7b86','Tractor','TRACTOR','Agricultural tractor used for farming operations',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc1d01-8660-11f1-bc8b-1091d1ed7b86','Harvester','HARVESTER','Machine used for harvesting crops',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc1ea1-8660-11f1-bc8b-1091d1ed7b86','Rotavator','ROTAVATOR','Equipment used for soil preparation',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc1f36-8660-11f1-bc8b-1091d1ed7b86','Cultivator','CULTIVATOR','Machine used for cultivating soil',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc1fd2-8660-11f1-bc8b-1091d1ed7b86','Seed Drill','SEED_DRILL','Equipment used for sowing seeds uniformly',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc2058-8660-11f1-bc8b-1091d1ed7b86','Sprayer','SPRAYER','Equipment used for spraying fertilizers and pesticides',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc20dc-8660-11f1-bc8b-1091d1ed7b86','Power Tiller','POWER_TILLER','Small agricultural machine used for tilling',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc2157-8660-11f1-bc8b-1091d1ed7b86','Thresher','THRESHER','Machine used to separate grains from harvested crops',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc21d7-8660-11f1-bc8b-1091d1ed7b86','Baler','BALER','Machine used to compress crop residue into bales',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('66fc2256-8660-11f1-bc8b-1091d1ed7b86','Laser Land Leveler','LASER_LAND_LEVELER','Equipment used for precision land leveling',1,'2026-07-23 06:33:22','2026-07-23 06:33:22');
/*!40000 ALTER TABLE `equipment_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment_images`
--

DROP TABLE IF EXISTS `equipment_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_images` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `equipment_id` char(36) NOT NULL,
  `image_url` varchar(500) NOT NULL,
  `display_order` int NOT NULL DEFAULT '1',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_equipment_images_equipment` (`equipment_id`),
  CONSTRAINT `fk_equipment_images_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment_images`
--

LOCK TABLES `equipment_images` WRITE;
/*!40000 ALTER TABLE `equipment_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment_pricing`
--

DROP TABLE IF EXISTS `equipment_pricing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_pricing` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `equipment_id` char(36) NOT NULL,
  `service_id` char(36) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_equipment_service` (`equipment_id`,`service_id`),
  KEY `idx_equipment_pricing_equipment` (`equipment_id`),
  KEY `idx_equipment_pricing_service` (`service_id`),
  CONSTRAINT `fk_equipment_pricing_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`),
  CONSTRAINT `fk_equipment_pricing_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment_pricing`
--

LOCK TABLES `equipment_pricing` WRITE;
/*!40000 ALTER TABLE `equipment_pricing` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment_pricing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoice_items`
--

DROP TABLE IF EXISTS `invoice_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoice_items` (
  `invoice_item_id` int NOT NULL AUTO_INCREMENT,
  `invoice_id` int NOT NULL COMMENT 'Associated invoice',
  `item_name` varchar(255) NOT NULL COMMENT 'Name of the product/service/equipment',
  `item_description` text COMMENT 'Additional item description',
  `quantity` decimal(10,2) NOT NULL COMMENT 'Quantity of the item',
  `unit` varchar(20) DEFAULT 'Unit' COMMENT 'Measurement unit (Day, Kg, Hour, Unit, etc.)',
  `unit_price` decimal(12,2) NOT NULL COMMENT 'Price per unit',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'Discount applied on this item',
  `tax_percentage` decimal(5,2) NOT NULL DEFAULT '0.00' COMMENT 'GST/Tax percentage',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'GST/Tax amount',
  `line_total` decimal(12,2) NOT NULL COMMENT 'Final amount for this line item',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`invoice_item_id`),
  KEY `fk_invoice_items_invoice` (`invoice_id`),
  KEY `idx_invoice_items_unit` (`unit`),
  CONSTRAINT `fk_invoice_items_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`invoice_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `invoice_items_chk_1` CHECK ((`quantity` > 0)),
  CONSTRAINT `invoice_items_chk_2` CHECK ((`unit_price` >= 0)),
  CONSTRAINT `invoice_items_chk_3` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `invoice_items_chk_4` CHECK ((`tax_percentage` >= 0)),
  CONSTRAINT `invoice_items_chk_5` CHECK ((`tax_amount` >= 0)),
  CONSTRAINT `invoice_items_chk_6` CHECK ((`line_total` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoice_items`
--

LOCK TABLES `invoice_items` WRITE;
/*!40000 ALTER TABLE `invoice_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `invoice_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `invoice_id` int NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(30) NOT NULL COMMENT 'Unique invoice number (e.g., INV-2026-000001)',
  `payment_id` int NOT NULL COMMENT 'Associated payment',
  `transaction_id` int NOT NULL COMMENT 'Associated settlement transaction',
  `customer_id` char(36) NOT NULL COMMENT 'Customer who made the payment',
  `seller_id` char(36) NOT NULL COMMENT 'Seller receiving the payment',
  `billing_address` text NOT NULL COMMENT 'Billing address snapshot',
  `seller_gst_number` varchar(20) DEFAULT NULL COMMENT 'Seller GST number snapshot',
  `subtotal` decimal(12,2) NOT NULL COMMENT 'Amount before tax and discount',
  `tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'GST or other taxes',
  `discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'Discount applied',
  `total_amount` decimal(12,2) NOT NULL COMMENT 'Final invoice amount',
  `currency` char(3) NOT NULL DEFAULT 'INR' COMMENT 'Currency code (ISO 4217)',
  `payment_date` datetime DEFAULT NULL COMMENT 'Date payment was completed',
  `invoice_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Invoice generation date',
  `due_date` datetime DEFAULT NULL COMMENT 'Invoice due date (if applicable)',
  `invoice_status` enum('GENERATED','SENT','PAID','CANCELLED') NOT NULL DEFAULT 'GENERATED' COMMENT 'Invoice status',
  `pdf_url` varchar(255) DEFAULT NULL COMMENT 'Invoice PDF location (future use)',
  `notes` text COMMENT 'Additional invoice notes',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`invoice_id`),
  UNIQUE KEY `invoice_number` (`invoice_number`),
  KEY `fk_invoice_payment` (`payment_id`),
  KEY `fk_invoice_transaction` (`transaction_id`),
  KEY `fk_invoice_customer` (`customer_id`),
  KEY `fk_invoice_seller` (`seller_id`),
  KEY `idx_invoice_payment_date` (`payment_date`),
  CONSTRAINT `fk_invoice_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_invoice_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_invoice_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_invoice_transaction` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`transaction_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `invoices_chk_1` CHECK ((`subtotal` >= 0)),
  CONSTRAINT `invoices_chk_2` CHECK ((`tax_amount` >= 0)),
  CONSTRAINT `invoices_chk_3` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `invoices_chk_4` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `message_attachments`
--

DROP TABLE IF EXISTS `message_attachments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `message_attachments` (
  `attachment_id` int NOT NULL AUTO_INCREMENT,
  `message_id` int NOT NULL COMMENT 'Associated message',
  `original_file_name` varchar(255) NOT NULL COMMENT 'Original file name uploaded by the user',
  `stored_file_name` varchar(255) NOT NULL COMMENT 'Unique file name stored on the server/cloud',
  `file_url` varchar(500) NOT NULL COMMENT 'Storage path or cloud URL',
  `file_type` enum('IMAGE','VIDEO','AUDIO','DOCUMENT','PDF','ZIP','OTHER') NOT NULL COMMENT 'Logical file category',
  `mime_type` varchar(100) NOT NULL COMMENT 'Actual MIME type (e.g. image/jpeg)',
  `file_size_bytes` bigint NOT NULL COMMENT 'File size in bytes',
  `file_hash` varchar(64) DEFAULT NULL COMMENT 'SHA-256 hash of the uploaded file',
  `attachment_status` enum('UPLOADING','AVAILABLE','DELETED','FAILED') NOT NULL DEFAULT 'AVAILABLE' COMMENT 'Current attachment status',
  `uploaded_by` char(36) NOT NULL COMMENT 'User who uploaded the attachment',
  `uploaded_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Attachment upload timestamp',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`attachment_id`),
  UNIQUE KEY `stored_file_name` (`stored_file_name`),
  KEY `fk_attachment_message` (`message_id`),
  KEY `fk_attachment_uploaded_by` (`uploaded_by`),
  KEY `idx_attachment_hash` (`file_hash`),
  CONSTRAINT `fk_attachment_message` FOREIGN KEY (`message_id`) REFERENCES `messages` (`message_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_attachment_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `message_attachments_chk_1` CHECK ((`file_size_bytes` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `message_attachments`
--

LOCK TABLES `message_attachments` WRITE;
/*!40000 ALTER TABLE `message_attachments` DISABLE KEYS */;
/*!40000 ALTER TABLE `message_attachments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `messages`
--

DROP TABLE IF EXISTS `messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `messages` (
  `message_id` int NOT NULL AUTO_INCREMENT,
  `conversation_id` int NOT NULL COMMENT 'Associated conversation',
  `sender_id` char(36) NOT NULL COMMENT 'User who sent the message',
  `message_type` enum('TEXT','IMAGE','VIDEO','DOCUMENT','LOCATION','SYSTEM') NOT NULL DEFAULT 'TEXT' COMMENT 'Type of message',
  `message_text` text COMMENT 'Message content',
  `reply_to_message_id` int DEFAULT NULL COMMENT 'Reply to another message',
  `is_edited` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Whether the message has been edited',
  `edited_at` datetime DEFAULT NULL COMMENT 'Message edit timestamp',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Soft delete flag',
  `deleted_at` datetime DEFAULT NULL COMMENT 'Message deletion timestamp',
  `sent_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Message sent timestamp',
  `delivered_at` datetime DEFAULT NULL COMMENT 'Message delivered timestamp',
  `read_at` datetime DEFAULT NULL COMMENT 'Message read timestamp',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`message_id`),
  KEY `fk_message_conversation` (`conversation_id`),
  KEY `fk_message_sender` (`sender_id`),
  KEY `idx_message_reply` (`reply_to_message_id`),
  CONSTRAINT `fk_message_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`conversation_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_message_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reply_message` FOREIGN KEY (`reply_to_message_id`) REFERENCES `messages` (`message_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `messages`
--

LOCK TABLES `messages` WRITE;
/*!40000 ALTER TABLE `messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL COMMENT 'User receiving the notification',
  `created_by` char(36) DEFAULT NULL COMMENT 'User/Admin who created the notification (NULL = System)',
  `reference_type` enum('BOOKING','ORDER','PAYMENT','TRANSACTION','REFUND','INVOICE','MESSAGE','CROP_INQUIRY','CROP_TRANSACTION','PRODUCT','EQUIPMENT','SERVICE','SYSTEM') NOT NULL COMMENT 'Business module associated with the notification',
  `reference_id` int DEFAULT NULL COMMENT 'Related record ID',
  `notification_type` enum('INFO','SUCCESS','WARNING','ERROR') NOT NULL DEFAULT 'INFO' COMMENT 'Notification category',
  `priority` enum('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL DEFAULT 'MEDIUM' COMMENT 'Notification priority',
  `title` varchar(255) NOT NULL COMMENT 'Notification title',
  `message` text NOT NULL COMMENT 'Notification message',
  `action_url` varchar(500) DEFAULT NULL COMMENT 'Frontend route or deep link',
  `is_read` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Read status',
  `read_at` datetime DEFAULT NULL COMMENT 'Date and time when notification was read',
  `delivery_status` enum('PENDING','SENT','FAILED') NOT NULL DEFAULT 'PENDING' COMMENT 'Notification delivery status',
  `expires_at` datetime DEFAULT NULL COMMENT 'Notification expiry date',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notification_user` (`user_id`),
  KEY `fk_notification_created_by` (`created_by`),
  KEY `idx_notification_expiry` (`expires_at`),
  CONSTRAINT `fk_notification_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_notification_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `order_item_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL COMMENT 'Order to which this item belongs',
  `product_id` int NOT NULL COMMENT 'Original product reference',
  `product_code` varchar(20) NOT NULL COMMENT 'Snapshot of product code',
  `product_name` varchar(150) NOT NULL COMMENT 'Snapshot of product name',
  `brand_name` varchar(100) DEFAULT NULL COMMENT 'Snapshot of brand name',
  `unit` varchar(30) NOT NULL COMMENT 'Snapshot of unit (Bag, Bottle, Kg, etc.)',
  `unit_price` decimal(10,2) NOT NULL COMMENT 'Price at the time of order',
  `quantity` int NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Discount applied on this order item',
  `total_price` decimal(10,2) NOT NULL COMMENT 'Final payable amount for this item',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_item_id`),
  UNIQUE KEY `uq_order_product` (`order_id`,`product_id`),
  KEY `fk_order_items_product` (`product_id`),
  KEY `idx_order_items_product_code` (`product_code`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `order_items_chk_1` CHECK ((`unit_price` >= 0)),
  CONSTRAINT `order_items_chk_2` CHECK ((`quantity` > 0)),
  CONSTRAINT `order_items_chk_3` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `order_items_chk_4` CHECK ((`total_price` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `order_id` int NOT NULL AUTO_INCREMENT,
  `order_code` varchar(20) NOT NULL COMMENT 'Unique order code (e.g., ORD000001)',
  `buyer_id` char(36) NOT NULL COMMENT 'User who placed the order',
  `seller_id` char(36) NOT NULL COMMENT 'Seller receiving the order',
  `address_id` int NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `payment_method` enum('COD','UPI','CARD','NET_BANKING') NOT NULL,
  `payment_status` enum('PENDING','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  `order_status` enum('PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','RETURNED') NOT NULL DEFAULT 'PENDING',
  `ordered_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `order_code` (`order_code`),
  KEY `fk_orders_buyer` (`buyer_id`),
  KEY `fk_orders_seller` (`seller_id`),
  KEY `idx_orders_payment_status` (`payment_status`),
  KEY `idx_orders_address` (`address_id`),
  CONSTRAINT `fk_orders_address` FOREIGN KEY (`address_id`) REFERENCES `delivery_addresses` (`address_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `orders_chk_1` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `payer_id` char(36) NOT NULL COMMENT 'User making the payment',
  `payee_id` char(36) NOT NULL COMMENT 'User receiving the payment',
  `reference_type` enum('EQUIPMENT_BOOKING','MARKETPLACE_ORDER','CROP_TRANSACTION','SERVICE_BOOKING') NOT NULL COMMENT 'Business module related to this payment',
  `reference_id` int NOT NULL COMMENT 'ID of the related booking/order/transaction',
  `amount` decimal(12,2) NOT NULL COMMENT 'Payment amount',
  `currency` char(3) NOT NULL DEFAULT 'INR' COMMENT 'Currency code (ISO 4217)',
  `payment_purpose` enum('FULL_PAYMENT','ADVANCE_PAYMENT','BALANCE_PAYMENT','SECURITY_DEPOSIT','PLATFORM_COMMISSION','REFUND') NOT NULL DEFAULT 'FULL_PAYMENT' COMMENT 'Purpose of the payment',
  `payment_method` enum('UPI','CARD','NET_BANKING','BANK_TRANSFER','CASH','WALLET') NOT NULL COMMENT 'Payment method used',
  `payment_status` enum('PENDING','PROCESSING','SUCCESS','FAILED','CANCELLED','REFUNDED') NOT NULL DEFAULT 'PENDING' COMMENT 'Current payment status',
  `gateway_name` varchar(100) DEFAULT NULL COMMENT 'Payment gateway name (e.g., Razorpay, Stripe)',
  `gateway_order_id` varchar(255) DEFAULT NULL COMMENT 'Order ID generated by the payment gateway',
  `gateway_transaction_id` varchar(255) DEFAULT NULL COMMENT 'Transaction ID generated by the payment gateway after successful payment',
  `payment_date` datetime DEFAULT CURRENT_TIMESTAMP COMMENT 'Payment date and time',
  `remarks` text COMMENT 'Additional payment remarks',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  KEY `fk_payment_payer` (`payer_id`),
  KEY `fk_payment_payee` (`payee_id`),
  KEY `idx_payment_date` (`payment_date`),
  CONSTRAINT `fk_payment_payee` FOREIGN KEY (`payee_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_payment_payer` FOREIGN KEY (`payer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `payments_chk_1` CHECK ((`amount` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `permission_name` varchar(100) NOT NULL,
  `permission_code` varchar(100) NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permission_name` (`permission_name`),
  UNIQUE KEY `permission_code` (`permission_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_categories`
--

DROP TABLE IF EXISTS `product_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_categories` (
  `category_id` int NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_name` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_categories`
--

LOCK TABLES `product_categories` WRITE;
/*!40000 ALTER TABLE `product_categories` DISABLE KEYS */;
INSERT INTO `product_categories` VALUES (1,'Seeds','Agricultural seeds for various crops',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(2,'Fertilizers','Organic and chemical fertilizers',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(3,'Pesticides','Products used for pest and disease control',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(4,'Bio Fertilizers','Environment-friendly biological fertilizers',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(5,'Micronutrients','Essential plant nutrients',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(6,'Plant Growth Regulators','Products that promote plant growth',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(7,'Irrigation Products','Drip irrigation and watering equipment',1,'2026-07-23 15:34:29','2026-07-23 15:34:29'),(8,'Farming Accessories','General farming tools and accessories',1,'2026-07-23 15:34:29','2026-07-23 15:34:29');
/*!40000 ALTER TABLE `product_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_images`
--

DROP TABLE IF EXISTS `product_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_images` (
  `image_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL COMMENT 'Product to which this image belongs',
  `image_url` varchar(500) NOT NULL COMMENT 'Image path or URL',
  `is_primary` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Main image displayed first',
  `display_order` int NOT NULL DEFAULT '1' COMMENT 'Image display sequence',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`image_id`),
  KEY `fk_product_images_product` (`product_id`),
  KEY `idx_product_images_primary` (`is_primary`),
  CONSTRAINT `fk_product_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_images`
--

LOCK TABLES `product_images` WRITE;
/*!40000 ALTER TABLE `product_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `product_code` varchar(20) NOT NULL COMMENT 'Unique product code (e.g., PRD000001)',
  `seller_id` char(36) NOT NULL COMMENT 'Seller who listed the product',
  `category_id` int NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `brand_name` varchar(100) DEFAULT NULL,
  `description` text,
  `price` decimal(10,2) NOT NULL,
  `stock_quantity` int NOT NULL DEFAULT '0',
  `unit` varchar(30) NOT NULL COMMENT 'Bag, Bottle, Kg, Packet, Litre, etc.',
  `delivery_type` enum('SELLER','PLATFORM','BOTH') NOT NULL DEFAULT 'SELLER',
  `product_status` enum('AVAILABLE','OUT_OF_STOCK','INACTIVE') NOT NULL DEFAULT 'AVAILABLE',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_id`),
  UNIQUE KEY `product_code` (`product_code`),
  KEY `fk_products_seller` (`seller_id`),
  KEY `fk_products_category` (`category_id`),
  KEY `idx_products_name` (`product_name`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `product_categories` (`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_products_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `products_chk_1` CHECK ((`price` >= 0)),
  CONSTRAINT `products_chk_2` CHECK ((`stock_quantity` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refunds`
--

DROP TABLE IF EXISTS `refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refunds` (
  `refund_id` int NOT NULL AUTO_INCREMENT,
  `payment_id` int NOT NULL COMMENT 'Associated payment being refunded',
  `transaction_id` int NOT NULL COMMENT 'Associated settlement transaction',
  `refund_amount` decimal(12,2) NOT NULL COMMENT 'Amount refunded',
  `currency` char(3) NOT NULL DEFAULT 'INR' COMMENT 'Currency code (ISO 4217)',
  `refund_type` enum('FULL','PARTIAL') NOT NULL COMMENT 'Type of refund',
  `refund_reason` varchar(255) NOT NULL COMMENT 'Reason for refund',
  `refund_status` enum('REQUESTED','APPROVED','PROCESSING','COMPLETED','REJECTED','FAILED') NOT NULL DEFAULT 'REQUESTED' COMMENT 'Current refund status',
  `gateway_refund_id` varchar(100) DEFAULT NULL COMMENT 'Refund ID returned by the payment gateway',
  `approved_by` char(36) DEFAULT NULL COMMENT 'Admin who approved the refund',
  `requested_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Date and time when refund was requested',
  `refund_date` datetime DEFAULT NULL COMMENT 'Date and time when refund was completed',
  `remarks` text COMMENT 'Additional refund remarks',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`refund_id`),
  UNIQUE KEY `gateway_refund_id` (`gateway_refund_id`),
  KEY `fk_refund_payment` (`payment_id`),
  KEY `fk_refund_transaction` (`transaction_id`),
  KEY `fk_refund_approved_by` (`approved_by`),
  KEY `idx_refund_currency` (`currency`),
  CONSTRAINT `fk_refund_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_refund_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_refund_transaction` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`transaction_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `refunds_chk_1` CHECK ((`refund_amount` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refunds`
--

LOCK TABLES `refunds` WRITE;
/*!40000 ALTER TABLE `refunds` DISABLE KEYS */;
/*!40000 ALTER TABLE `refunds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review_replies`
--

DROP TABLE IF EXISTS `review_replies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_replies` (
  `reply_id` int NOT NULL AUTO_INCREMENT,
  `review_id` int NOT NULL COMMENT 'Associated review',
  `parent_reply_id` int DEFAULT NULL COMMENT 'Parent reply for nested replies',
  `replied_by` char(36) NOT NULL COMMENT 'User or admin who posted the reply',
  `reply_text` text NOT NULL COMMENT 'Reply content',
  `likes_count` int NOT NULL DEFAULT '0' COMMENT 'Number of likes received by this reply',
  `is_edited` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Whether the reply has been edited',
  `edited_at` datetime DEFAULT NULL COMMENT 'Reply edit timestamp',
  `reply_status` enum('ACTIVE','HIDDEN','DELETED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Current reply status',
  `admin_notes` text COMMENT 'Internal moderation notes',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reply_id`),
  KEY `fk_review_reply_review` (`review_id`),
  KEY `fk_review_reply_parent` (`parent_reply_id`),
  KEY `fk_review_reply_user` (`replied_by`),
  KEY `idx_review_reply_likes` (`likes_count`),
  CONSTRAINT `fk_review_reply_parent` FOREIGN KEY (`parent_reply_id`) REFERENCES `review_replies` (`reply_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_review_reply_review` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_review_reply_user` FOREIGN KEY (`replied_by`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_replies`
--

LOCK TABLES `review_replies` WRITE;
/*!40000 ALTER TABLE `review_replies` DISABLE KEYS */;
/*!40000 ALTER TABLE `review_replies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review_reports`
--

DROP TABLE IF EXISTS `review_reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_reports` (
  `report_id` int NOT NULL AUTO_INCREMENT,
  `review_id` int DEFAULT NULL COMMENT 'Reported review',
  `reply_id` int DEFAULT NULL COMMENT 'Reported review reply',
  `reported_by` char(36) NOT NULL COMMENT 'User who submitted the report',
  `report_reason` enum('SPAM','ABUSE','FAKE_REVIEW','OFFENSIVE_CONTENT','HARASSMENT','MISLEADING_INFORMATION','OTHER') NOT NULL COMMENT 'Reason for reporting',
  `report_description` text COMMENT 'Additional explanation provided by the reporter',
  `report_status` enum('PENDING','UNDER_REVIEW','RESOLVED','REJECTED') NOT NULL DEFAULT 'PENDING' COMMENT 'Current moderation status',
  `resolved_by` char(36) DEFAULT NULL COMMENT 'Administrator who resolved the report',
  `admin_action` enum('NONE','WARNING_ISSUED','HIDE_REVIEW','DELETE_REVIEW','DELETE_REPLY','ACCOUNT_SUSPENDED','NO_ACTION') NOT NULL DEFAULT 'NONE' COMMENT 'Action taken by administrator',
  `resolution_notes` text COMMENT 'Internal notes about the final resolution',
  `resolved_at` datetime DEFAULT NULL COMMENT 'Date and time when report was resolved',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`report_id`),
  KEY `fk_report_review` (`review_id`),
  KEY `fk_report_reply` (`reply_id`),
  KEY `fk_report_reported_by` (`reported_by`),
  KEY `fk_report_resolved_by` (`resolved_by`),
  KEY `idx_report_created` (`created_at`),
  CONSTRAINT `fk_report_reply` FOREIGN KEY (`reply_id`) REFERENCES `review_replies` (`reply_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_report_reported_by` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_report_resolved_by` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_report_review` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_reports`
--

LOCK TABLES `review_reports` WRITE;
/*!40000 ALTER TABLE `review_reports` DISABLE KEYS */;
/*!40000 ALTER TABLE `review_reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `review_id` int NOT NULL AUTO_INCREMENT,
  `reviewer_id` char(36) NOT NULL COMMENT 'User who submitted the review',
  `reviewed_user_id` char(36) NOT NULL COMMENT 'User receiving the review',
  `review_type` enum('PRODUCT','EQUIPMENT','SERVICE','CROP_TRANSACTION','SELLER','BUYER') NOT NULL COMMENT 'Type of entity being reviewed',
  `reference_id` int NOT NULL COMMENT 'ID of the related product, equipment, service, transaction, etc.',
  `rating` tinyint NOT NULL COMMENT 'Star rating (1 to 5)',
  `review_title` varchar(255) DEFAULT NULL COMMENT 'Short review title',
  `review_text` text COMMENT 'Detailed review',
  `helpful_count` int NOT NULL DEFAULT '0' COMMENT 'Number of users who found this review helpful',
  `is_verified` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Verified purchase, booking or transaction',
  `is_anonymous` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Whether reviewer identity is hidden',
  `review_status` enum('ACTIVE','HIDDEN','REPORTED','DELETED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Current review status',
  `admin_notes` text COMMENT 'Internal notes for moderators or administrators',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`review_id`),
  KEY `fk_review_reviewer` (`reviewer_id`),
  KEY `fk_review_reviewed_user` (`reviewed_user_id`),
  KEY `idx_review_created` (`created_at`),
  CONSTRAINT `fk_review_reviewed_user` FOREIGN KEY (`reviewed_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_review_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `role_id` char(36) NOT NULL,
  `permission_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_role_permission` (`role_id`,`permission_id`),
  KEY `idx_role_permissions_role` (`role_id`),
  KEY `idx_role_permissions_permission` (`permission_id`),
  CONSTRAINT `fk_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `role_name` varchar(100) NOT NULL,
  `role_code` varchar(50) NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `role_name` (`role_name`),
  UNIQUE KEY `role_code` (`role_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES ('4b30b1b2-85bd-11f1-bc8b-1091d1ed7b86','Farmer','FARMER','Can buy equipment and sell crops',1,'2026-07-22 11:05:48','2026-07-22 11:05:48'),('4b30b96f-85bd-11f1-bc8b-1091d1ed7b86','Equipment Owner','EQUIPMENT_OWNER','Can rent equipment',1,'2026-07-22 11:05:48','2026-07-22 11:05:48'),('4b30cbe2-85bd-11f1-bc8b-1091d1ed7b86','Product Seller','PRODUCT_SELLER','Can sell agricultural products',1,'2026-07-22 11:05:48','2026-07-22 11:05:48'),('4b30cd03-85bd-11f1-bc8b-1091d1ed7b86','Crop Buyer','CROP_BUYER','Can purchase crops',1,'2026-07-22 11:05:48','2026-07-22 11:05:48'),('4b30cdef-85bd-11f1-bc8b-1091d1ed7b86','Driver','DRIVER','Handles equipment transportation',1,'2026-07-22 11:05:48','2026-07-22 11:05:48'),('4b30ceb0-85bd-11f1-bc8b-1091d1ed7b86','Admin','ADMIN','Has full system access',1,'2026-07-22 11:05:48','2026-07-22 11:05:48');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `service_name` varchar(100) NOT NULL,
  `service_code` varchar(50) NOT NULL,
  `service_unit` enum('PER_ACRE','PER_TRIP','NEGOTIABLE') NOT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_name` (`service_name`),
  UNIQUE KEY `service_code` (`service_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES ('67093a35-8660-11f1-bc8b-1091d1ed7b86','Ploughing','PLOUGHING','PER_ACRE','Land ploughing service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('67093e45-8660-11f1-bc8b-1091d1ed7b86','Rotavator','ROTAVATOR','PER_ACRE','Soil preparation using rotavator',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('67093f55-8660-11f1-bc8b-1091d1ed7b86','Cultivator','CULTIVATOR','PER_ACRE','Cultivator farming service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('67093fe2-8660-11f1-bc8b-1091d1ed7b86','Seed Sowing','SEED_SOWING','PER_ACRE','Seed sowing service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('67094069-8660-11f1-bc8b-1091d1ed7b86','Spraying','SPRAYING','PER_ACRE','Pesticide and fertilizer spraying',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('670940ed-8660-11f1-bc8b-1091d1ed7b86','Harvesting','HARVESTING','PER_ACRE','Crop harvesting service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('6709416e-8660-11f1-bc8b-1091d1ed7b86','Transportation','TRANSPORTATION','PER_TRIP','Agricultural transport service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22'),('670941ee-8660-11f1-bc8b-1091d1ed7b86','Water Tank','WATER_TANK','PER_TRIP','Water transportation service',1,'2026-07-23 06:33:22','2026-07-23 06:33:22');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transactions`
--

DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `transaction_id` int NOT NULL AUTO_INCREMENT,
  `payment_id` int NOT NULL COMMENT 'Associated payment',
  `payer_id` char(36) NOT NULL COMMENT 'User who made the payment',
  `receiver_id` char(36) NOT NULL COMMENT 'User receiving the payment',
  `gross_amount` decimal(12,2) NOT NULL COMMENT 'Total amount paid by the payer',
  `commission_percentage` decimal(5,2) NOT NULL DEFAULT '0.00' COMMENT 'Platform commission percentage applied',
  `platform_commission` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'Commission retained by AgriConnect',
  `net_amount` decimal(12,2) NOT NULL COMMENT 'Amount transferred to the receiver',
  `currency` char(3) NOT NULL DEFAULT 'INR' COMMENT 'Currency code (ISO 4217)',
  `transaction_status` enum('PENDING','PROCESSING','SETTLED','FAILED','CANCELLED') NOT NULL DEFAULT 'PENDING' COMMENT 'Settlement status',
  `settlement_date` datetime DEFAULT NULL COMMENT 'Date and time when settlement completed',
  `remarks` text COMMENT 'Additional transaction remarks',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`transaction_id`),
  KEY `fk_transaction_payment` (`payment_id`),
  KEY `fk_transaction_payer` (`payer_id`),
  KEY `fk_transaction_receiver` (`receiver_id`),
  KEY `idx_transaction_created` (`created_at`),
  CONSTRAINT `fk_transaction_payer` FOREIGN KEY (`payer_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_transaction_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_transaction_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `transactions_chk_1` CHECK ((`gross_amount` > 0)),
  CONSTRAINT `transactions_chk_2` CHECK ((`commission_percentage` >= 0)),
  CONSTRAINT `transactions_chk_3` CHECK ((`platform_commission` >= 0)),
  CONSTRAINT `transactions_chk_4` CHECK ((`net_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transactions`
--

LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_documents`
--

DROP TABLE IF EXISTS `user_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_documents` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `user_id` char(36) NOT NULL,
  `document_type_id` char(36) NOT NULL,
  `document_number` varchar(100) NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `verification_status` enum('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING',
  `verified_by` char(36) DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_documents_user` (`user_id`),
  KEY `idx_user_documents_document_type` (`document_type_id`),
  KEY `idx_user_documents_status` (`verification_status`),
  KEY `idx_user_documents_verified_by` (`verified_by`),
  CONSTRAINT `fk_user_documents_document_type` FOREIGN KEY (`document_type_id`) REFERENCES `document_types` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_user_documents_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_user_documents_verified_by` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_documents`
--

LOCK TABLES `user_documents` WRITE;
/*!40000 ALTER TABLE `user_documents` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_roles`
--

DROP TABLE IF EXISTS `user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_roles` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `user_id` char(36) NOT NULL,
  `role_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_role` (`user_id`,`role_id`),
  KEY `idx_user_roles_user` (`user_id`),
  KEY `idx_user_roles_role` (`role_id`),
  CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_roles`
--

LOCK TABLES `user_roles` WRITE;
/*!40000 ALTER TABLE `user_roles` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` char(36) NOT NULL DEFAULT (uuid()),
  `first_name` varchar(75) NOT NULL,
  `last_name` varchar(75) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `profile_image_url` varchar(500) DEFAULT NULL,
  `gender` enum('MALE','FEMALE') NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `preferred_language` enum('en','hi','mr') NOT NULL DEFAULT 'en',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_verified` tinyint(1) NOT NULL DEFAULT '0',
  `verification_status` enum('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  `latitude` decimal(9,6) DEFAULT NULL,
  `longitude` decimal(9,6) DEFAULT NULL,
  `village` varchar(100) DEFAULT NULL,
  `taluka` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `pincode` varchar(10) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `idx_users_email` (`email`),
  KEY `idx_users_phone` (`phone`),
  KEY `idx_users_location` (`latitude`,`longitude`),
  KEY `idx_users_district` (`district`),
  KEY `idx_users_state` (`state`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `verification_requests`
--

DROP TABLE IF EXISTS `verification_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `verification_requests` (
  `verification_id` int NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL COMMENT 'User requesting verification',
  `verification_type` enum('IDENTITY','AADHAAR','PAN','ADDRESS','BUSINESS','EQUIPMENT','SERVICE_PROVIDER','BANK_ACCOUNT','OTHER') NOT NULL COMMENT 'Type of verification',
  `reference_id` int DEFAULT NULL COMMENT 'Related record ID (equipment, business, etc.)',
  `document_name` varchar(255) NOT NULL COMMENT 'Original uploaded document name',
  `document_url` varchar(500) NOT NULL COMMENT 'Location of uploaded document',
  `document_hash` varchar(64) DEFAULT NULL COMMENT 'SHA-256 hash of uploaded document',
  `verification_status` enum('PENDING','UNDER_REVIEW','APPROVED','REJECTED','EXPIRED') NOT NULL DEFAULT 'PENDING' COMMENT 'Current verification status',
  `verified_by` char(36) DEFAULT NULL COMMENT 'Administrator who verified the request',
  `verification_notes` text COMMENT 'Internal verification remarks',
  `rejection_reason` text COMMENT 'Reason for rejection',
  `requested_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Verification request timestamp',
  `verified_at` datetime DEFAULT NULL COMMENT 'Verification completion timestamp',
  `expiry_date` date DEFAULT NULL COMMENT 'Expiry date of the verified document',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`verification_id`),
  KEY `fk_verification_user` (`user_id`),
  KEY `fk_verification_admin` (`verified_by`),
  KEY `idx_verification_hash` (`document_hash`),
  CONSTRAINT `fk_verification_admin` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_verification_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verification_requests`
--

LOCK TABLES `verification_requests` WRITE;
/*!40000 ALTER TABLE `verification_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `verification_requests` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-24 15:33:59
