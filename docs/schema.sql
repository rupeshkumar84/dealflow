-- Reference schema. Hibernate creates and updates these tables automatically (ddl-auto=update).
CREATE TABLE users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,            -- BCrypt hash only
  created_at    DATETIME(6)  NOT NULL
);

CREATE TABLE business_profiles (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT       NOT NULL UNIQUE,
  business_name  VARCHAR(150) NOT NULL,
  description    VARCHAR(1000),
  category       VARCHAR(30)  NOT NULL,
  city           VARCHAR(80)  NOT NULL,
  website        VARCHAR(200),
  contact_email  VARCHAR(150),                    -- shown only to matched businesses
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE listings (                           -- Needs and Offers in one table
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  business_id  BIGINT       NOT NULL,
  type         VARCHAR(10)  NOT NULL,             -- NEED or OFFER
  title        VARCHAR(150) NOT NULL,
  description  VARCHAR(1000),
  category     VARCHAR(30)  NOT NULL,
  city         VARCHAR(80)  NOT NULL,
  active       BIT          NOT NULL,
  created_at   DATETIME(6)  NOT NULL,
  FOREIGN KEY (business_id) REFERENCES business_profiles(id),
  INDEX idx_listing_type_active (type, active)
);

CREATE TABLE listing_tags (
  listing_id BIGINT NOT NULL,
  tag        VARCHAR(40),
  FOREIGN KEY (listing_id) REFERENCES listings(id)
);

CREATE TABLE meetings (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  host_id      BIGINT       NOT NULL,
  guest_id     BIGINT,                            -- optional invited business
  title        VARCHAR(150) NOT NULL,
  room_id      VARCHAR(40)  NOT NULL UNIQUE,      -- random code used in the invite link
  scheduled_at DATETIME(6),                       -- empty = instant call
  created_at   DATETIME(6)  NOT NULL,
  FOREIGN KEY (host_id)  REFERENCES business_profiles(id),
  FOREIGN KEY (guest_id) REFERENCES business_profiles(id)
);
