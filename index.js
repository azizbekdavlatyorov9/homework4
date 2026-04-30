const http = require("http");
const { read_file, write_file } = require("./file-system/file");
const { v4 } = require("uuid");
const bcrypt = require("bcryptjs");
const {sendMessage} = require("./utils/email.sender")

const options = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

const app = http.createServer((req, res) => {
  //Register
  if (req.method === "POST" && req.url === "/register") {
    req.on("data", async (chunk) => {
      const { username, email, password } = JSON.parse(chunk);

      if (!username || !email || !password) {
        res.writeHead(400, options);
        return res.end(
          JSON.stringify({
            message: "username, email, password are required",
          }),
        );
      }

      const workers = read_file("workers.json");

      const foundedWorker = workers.find((user) => user.username === username);

      if (foundedWorker) {
        res.writeHead(400, options);
        return res.end(
          JSON.stringify({
            message: "Username already taken",
          }),
        );
      }

      const foundedEmail = workers.find((user) => user.email === email);
      if (foundedEmail) {
        res.writeHead(400, options);
        return res.end(JSON.stringify({
          message: "Email already exists",
        }));
      }

      const hashPassword = await bcrypt.hash(password, 10);

      const randomNumber = Array.from({ length: 6 }, () =>
        Math.floor(Math.random() * 10),
      ).join("");

      await sendMessage(email, randomNumber);

      workers.push({
        id: v4(),
        username,
        email,
        password: hashPassword,
        "otp": randomNumber
      });

      write_file("workers.json", workers);
      res.writeHead(201, options);
      res.end(
        JSON.stringify({
          message: "Registered",
        }),
      );
    });
  }




  //Login
  if (req.method === "POST" && req.url === "/login") {
    req.on("data", async (chunk) => {
      const { email, password} = JSON.parse(chunk)
      const workers = read_file("workers.json");
      
      const foundedWorker = workers.find((item) => item.email === email);

      if (!foundedWorker) {
        res.writeHead(401, options);
        return res.end(
          JSON.stringify({
            message: "Worker not found",
          }),
        );
      }
      const checkPassword = await bcrypt.compare(
        password,
        foundedWorker.password,
      );

      if (checkPassword) {
        const randomNumber = Array.from({ length: 6 }, () =>
          Math.floor(Math.random() * 10),
        ).join("");

        await sendMessage(email, randomNumber);

        workers.forEach((item) => {
          if (item.email === email) {
            item.otp = randomNumber;
          }
        });

        write_file("workers.json", workers)
      
        res.writeHead(200, options);
        return res.end(
          JSON.stringify({
            message: "Success",
          } ),
        );
      } else {
        res.writeHead(401, options);
        return res.end(JSON.stringify({
          message: "Wrong password",
        }));
      }
    });
  }

//// verify
if(req.method === "POST" && req.url === "/verify"){
  req.on("data", (chunk) => {
    const {email, otp} = JSON.parse(chunk)

    const workers = read_file("workers.json")

    const foundedEmail = workers.find((item) => item.email === email)

    if(!foundedEmail){
      res.writeHead(401, options)
      return res.end(JSON.stringify({
        message:"Email not found"
      }))
    }
    if(!foundedEmail.otp){
      res.writeHead(401, options)
      return res.end(JSON.stringify({
        message:"Otp not found"
      }))
    }
    if(foundedEmail.otp !== otp){
      res.writeHead(401, options)
      return res.end(JSON.stringify({
        message:"Wrong otp"
      }))
    }
    workers.forEach((worker) =>{
      if(worker.email === email){
        worker.otp = ""
      }
    })

    write_file("workers.json", workers)
    res.writeHead(200, options)
    res.end(JSON.stringify({
      message: "Success"
    }))
  })
}




          ///////////////  Drugs ////////////
  //GET
  if (req.method === "GET" && req.url === "/get_all_drugs") {
    const drugs = read_file("drugs.json");

    res.writeHead(200, options);
    res.end(JSON.stringify(drugs));
  }

  //GETONE
  if (req.method === "GET" && req.url === "/get_one_drug/" + reqId) {
    const drugs = read_file("drugs.json");

    const foundedDrug = drugs.find((item) => item.id === reqId);

    if (!foundedDrug) {
      res.writeHead(404, options);
      return res.end(
        JSON.stringify({
          message: "Drugs not found",
        }),
      );
    }
    res.writeHead(200, options);
    res.end(JSON.stringify(drugs));
  }
  //POST
  if (req.method === "POST" && req.url === "/add_drug") {
    req.on("data", (chunk) => {
      const { name, price } = JSON.parse(chunk);

      const fileData = read_file("drugs.json");

      fileData.push({
        id: v4(),
        name,
        price,
      });

      write_file("drugs.json", fileData);
      res.writeHead(201, options);
      res.end(
        JSON.stringify({
          message: "Added new Drug",
        }),
      );
    });
  }

  //PUT
  if (req.method === "PUT" && req.url === "/update_drug/" + reqId) {
    req.on("data", (chunk) => {
      const { name, price } = JSON.parse(chunk);

      const fileData = read_file("drugs.json");
      const foundedDrug = fileData.find((drugs) => drugs.id === reqId);

      if (!foundedDrug) {
        res.writeHead(404, options);
        res.end(
          JSON.stringify({
            message: "Drug not found",
          }),
        );
      }

      fileData.forEach((item) => {
        if (item.id === reqId) {
          ((item.name = name ? name : item.name),
            (item.price = price ? price : item.price));
        }
      });

      write_file("drugs.json", fileData);
      res.writeHead(200, options);
      res.end(
        JSON.stringify({
          message: "Updated drug",
        }),
      );
    });
  }

  //Delete
  if (req.method === "DELETE" && req.url === "/delete_drug/" + reqId) {
    const drugs = read_file("drugs.json");

    const foundedDrug = drugs.find((item) => item.id == reqId);

    if (!foundedDrug) {
      res.writeHead(404, options);
      return res.end(
        JSON.stringify({
          message: "Drug not found",
        }),
      );
    }

    fruits.forEach((item, index) => {
      if (item.id === reqId) {
        drugs.splice(index, 1);
      }
    });

    write_file("drugs.json", drugs);
    res.writeHead(200, options);
    res.end(
      JSON.stringify({
        message: "Drug deleted successfully",
      }),
    );
  }

});

app.listen(3000, () => {
  console.log("Ishladi");
});

