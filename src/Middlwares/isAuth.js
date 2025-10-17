import jwt from 'jsonwebtoken'
import User from '../Models/Users'

export const authenticateUser = async (req, res, next) => {
    try {
      const accessToken = req.cookies.accessToken;

      let decoded;

      try {
          decoded = jwt.verify(accessToken,process.env.SECRET_TOKEN)
      } catch (error) {
          return res.status(500).json('internal server Error')
      }

      let user = await User.findById(decoded._id);

      if(!user) return res.status(401).json('user not exsist')

        req.user = user;
        next()
    } catch (err) {
      return res.status(401).json({ error: "Unauthorized" });
    }
  };
  
 