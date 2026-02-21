import * as authController from "./controller/authController.js";
import * as twoFactorController from "./controller/twoFactorController.js";
import * as oauthController from "./controller/oauthController.js";
import * as authService from "./service/authService.js";
import * as twoFactorService from "./service/twoFactorService.js";
import * as oauthService from "./service/oauthService.js";
import * as authDto from "./dto/auth.dto.js";
import * as twoFactorDto from "./dto/twoFactor.dto.js";
import * as oauthDto from "./dto/oauth.dto.js";

export {
  authController,
  twoFactorController,
  oauthController,
  authService,
  twoFactorService,
  oauthService,
  authDto,
  twoFactorDto,
  oauthDto,
};
