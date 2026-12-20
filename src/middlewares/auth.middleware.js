import * as dbService from "../DB/dbService.js";
import TokenModel from "../DB/models/token.model.js";
import UserModel, { roleEnum } from "../DB/models/user.model.js";
import { getSignature, verifyToken } from "../utils/token/token.utils.js";

export const tokenTypeEnum = {
  ACCESS: "ACCESS",
  REFRESH: "REFRESH",
};

const decodedToken = async ({
  authorization,
  tokenType = tokenTypeEnum.ACCESS,
} = {}) => {
  const [prefix, token] = authorization?.split(" ") || [];
  console.log(prefix);
  
 
  
  if (!prefix || !token) {
    throw new Error("Invalid Token", { cause: 400 });
  }

  const signatures = await getSignature({ signatureLevel: prefix });
  const secretKey =
    tokenType === tokenTypeEnum.ACCESS
      ? signatures.accessSignature
      : signatures.refreshSignature;

  if (!secretKey) {
    throw new Error("Invalid Token Prefix", { cause: 400 });
  }

  const decoded = verifyToken({ token, secretKey });

  if (!decoded?.jti) {
    throw new Error("Invalid Token", { cause: 401 });
  }

  const revokedToken = await dbService.findOne({
    model: TokenModel,
    filter: { jwtid: decoded.jti },
  });

  if (revokedToken) {
    throw new Error("Token is Revoked", { cause: 401 });
  }

  const user = await dbService.findById({
    model: UserModel,
    id: decoded.id,
  });

  if (!user) {
    throw new Error("Not Registered Account", { cause: 404 });
  }

  return { user, decoded };
};

export const authentication = ({ tokenType = tokenTypeEnum.ACCESS } = {}) => {
  return async (req, res, next) => {
    try {
      const { user, decoded } = await decodedToken({
        authorization: req.headers.authorization,
        tokenType,
      });
      req.user = user;
      req.decoded = decoded;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};

export const authorization = ({ accessRoles = [] } = {}) => {
  return (req, res, next) => {
    console.log("User Role:", req.user?.role);
    console.log("Access Roles:", accessRoles);
    console.log("Role Enum:", roleEnum);

    if (!req.user || !accessRoles.includes(req.user.role)) {
      return next(new Error("Unauthorized Access", { cause: 403 }));
    }

    return next();
  };
};