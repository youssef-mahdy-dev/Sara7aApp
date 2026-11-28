export function corsOptions() {
  const whiteList = process.env.WHITELIST.split(",")
  .map((origin)=>origin.trim())

  const corsOptions = {
    origin: function (origin,callback) {
        if(!origin){
            return callback(null,true)
        }

        if(whiteList.includes(origin)){
            return callback(null,true)
        }
        
    },

    method:["GET", "POST", "PATCH", "DELETE"]
  }
  return corsOptions
}
