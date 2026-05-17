CREATE TABLE `items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`device` varchar(255) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'off',
	`room` varchar(255) NOT NULL,
	`description` text NOT NULL DEFAULT (''),
	`image` varchar(512),
	CONSTRAINT `items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(255) NOT NULL,
	`password` varchar(255) NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
