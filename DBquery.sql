create database cloudstok_calendify;

use cloudstok_calendify;

CREATE TABLE `meetings` (
   `id` int NOT NULL AUTO_INCREMENT,
   `title` varchar(200) NOT NULL,
   `description` text,
   `slot_start_time` datetime DEFAULT NULL,
   `slot_end_time` datetime DEFAULT NULL,
   `attendies` json DEFAULT NULL,
   `owner` varchar(60) NOT NULL,
   `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
   `status` enum('completed','upcoming','active') DEFAULT 'upcoming',
   PRIMARY KEY (`id`)
 ) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci



 CREATE TABLE `users` (
   `id` int NOT NULL AUTO_INCREMENT,
   `user_id` varchar(100) NOT NULL,
   `user_name` varchar(100) DEFAULT NULL,
   `designation` varchar(60) DEFAULT NULL,
   `password` varchar(100) NOT NULL,
   `role` enum('admin','user') DEFAULT 'user',
   `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
   PRIMARY KEY (`id`)
 ) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci