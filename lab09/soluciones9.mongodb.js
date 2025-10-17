/*1) Especificar en la colección users las siguientes reglas de validación: El campo name
(requerido) debe ser un string con un máximo de 30 caracteres, email (requerido) debe
ser un string que matchee con la expresión regular: "^(.*)@(.*)\\.(.{2,4})$" ,
password (requerido) debe ser un string con al menos 50 caracteres. */

use('mflix')
db.runCommand({
    collMod : "users",
    validator: { $jsonSchema: {
        required: ["name","email","password"],
        properties: {
            name:{
                bsonType: 'string',
                maxLength: 30,
            },
            email: {
                bsonType: 'string',
                pattern: '^(.*)@(.*)\\.(.{2,4})$'
            },
            password: {
                bsonType: 'string',
                minLength: 50,
            }
        }
    }
    }
})

//Testear que las reglas de validacion funcionen correctamente



/*2) Obtener metadata de la colección users que garantice que las reglas de validación
fueron correctamente aplicadas. */

db.getCollectionInfos( { name: "users" } )

/*3)Especificar en la colección theaters las siguientes reglas de validación: El campo
theaterId (requerido) debe ser un int y location (requerido) debe ser un object con:
a. un campo address (requerido) que sea un object con campos street1, city, state
y zipcode todos de tipo string y requeridos
b. un campo geo (no requerido) que sea un object con un campo type, con valores
posibles “Point” o null y coordinates que debe ser una lista de 2 doubles
Por último, estas reglas de validación no deben prohibir la inserción o actualización de
documentos que no las cumplan sino que solamente deben advertir.  */

db.runCommand({
    collMod: "theaters",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["theaterId", "location", "address"],
            properties: {
                theaterId: { bsonType: "int" },
                location: {
                    bsonType: "object",
                    required: ["address"],
                    properties: {
                        address: {
                            bsonType: "object",
                            required: ["street1", "city", "state", "zipcode"],
                            properties: {
                                street1: { bsonType: "string" },
                                city: { bsonType: "string" },
                                state: { bsonType: "string" },
                                zipcode: { bsonType: "string" }
                            }
                        },
                        geo: {
                            bsonType: "object",
                            required: ["type", "coordinates"],
                            properties: {
                                type: {
                                    enum: ["Point", null]
                                },
                                coordinates: {
                                    bsonType: "array",
                                    items: { bsonType: "double" },
                                    maxItems: 2,
                                    minItems: 2
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    validationAction: "warn"
})

/*4) Especificar en la colección movies las siguientes reglas de validación: El campo title
(requerido) es de tipo string, year (requerido) int con mínimo en 1900 y máximo en 3000,
y que tanto cast, directors, countries, como genres sean arrays de strings sin
duplicados.
a. Hint: Usar el constructor NumberInt() para especificar valores enteros a la hora
de insertar documentos. Recordar que mongo shell es un intérprete javascript y
en javascript los literales numéricos son de tipo Number (double). */

db.runCommand({
    collMod: "movies",
    validator: { 
        $jsonSchema : {
            bsonType:"object",
            required: ["title","year"],
            properties: {
                title: {
                    bsonType:"string",
                },
                year: {
                    bsonType: "int",
                    minimum:1900,
                    maximum:3000,
                },
                cast: {
                    bsonType: "array",
                    uniqueItems: true,
                },
                directors:{
                    bsonType: "array",
                    uniqueItems: true,
                },
                countries: {
                    bsonType: "array",
                    uniqueItems: true,
                },
                genres: {
                    bsonType: "array",
                    uniqueItems: true,
                }
            }
    }

    }
})

/*5) Crear una colección userProfiles con las siguientes reglas de validación: Tenga un
campo user_id (requerido) de tipo “objectId”, un campo language (requerido) con alguno
de los siguientes valores [ “English”, “Spanish”, “Portuguese” ] y un campo
favorite_genres (no requerido) que sea un array de strings sin duplicados. */

db.createCollection("userProfiles",
    {
        validator: {
            $jsonSchema : {
                bsonType : "object",
                required: ["user_id","language"],
                properties : {
                    user_id: {
                        bsonType: "objectId",
                    },
                    language: {
                        bsonType: "string",
                        enum: ["English", "Spanish", "Portuguese"]
                    },
                    favorite_genres: {
                        bsonType: "array",
                        uniqueItems: true,
                    }
                }  
            }
    }}
)

/*6) Identificar los distintos tipos de relaciones (One-To-One, One-To-Many) en las
colecciones movies y comments. Determinar si se usó documentos anidados o
referencias en cada relación y justificar la razón.*/


/*Hay una relación One-to-Many entre movies y comments.
 Se utilizó una referencia (movie_id) desde comments hacia movie.
 Esta decisión puede haber sido para reducir el tamaño y la cantidad de modificaciones
 al documento de cada película debido a que no siempre serán relevantes los comentarios
 al trabajar con ellas.*/


 /*7) Debe crear el modelo de datos en mongodb aplicando las estrategias “Modelo de datos
anidados” y Referencias. El modelo de datos debe permitir responder las queries de
manera eficiente. Inserte algunos documentos para las colecciones del modelo de datos. Opcionalmente
puede especificar una regla de validación de esquemas para las colecciones.*/
/*Queries
I.
Listar el id, titulo, y precio de los libros y sus categorías de un autor en particular
II.
Cantidad de libros por categorías
III.
Listar el nombre y dirección entrega y el monto total (quantity * price) de sus
pedidos para un order_id dado. */




use ('shop');

db.books.deleteMany({});


/*I) Listar el id, titulo, y precio de los libros y sus categorías de un autor en particular */

/*Cada documento representa un libro e incluye su categoría de forma anidada */
/*
db.books.insertMany([
    {
      _id: "1",
      title: "Learning MySQL",
      author: "Jesper Wisborg Krogh",
      price: 34.31,
      category: { _id: "1", name: "Databases" }
    },
    {
      _id: "2",
      title: "JavaScript Next",
      author: "Raju Gandhi",
      price: 36.7,
      category: { _id: "1" }
    },
    {
      _id: "3",
      title: "The Complete Robot",
      author: "Isaac Asimov",
      price: 12.13,
      category: { _id: "2", name: "Science Fiction" }
    },
    {
      _id: "4",
      title: "Foundation and Earth",
      author: "Isaac Asimov",
      price: 11.07,
      category: { _id: "2" }
    },
    {
      _id: "5",
      title: "The Da Vinci Code",
      author: "Dan Brown",
      price: 7.99,
      category: { _id: "3", name: "Thriller" }
    },
    {
      _id: "6",
      title: "A Column of Fire",
      author: "Ken Follett",
      price: 6.99,
      category: { _id: "3" }
    }
]);
*/


/*I) Listar el id, titulo, y precio de los libros y sus categorías de un autor en particular */


db.books.find(
    { author: "Ken Follett" }, 
    {
      _id: 1,
      title: 1,
      price: 1,
      "category._id": 1 // Solo queremos el ID de la categoría
    }
).pretty();

/*II) Cantidad de libros por categorías */

db.books.aggregate([
    {
      $group: {
        _id: { $ifNull: ["$category.name", "Unknown"] }, // Agrupamos por el nombre de la categoría o "Unknown" si falta
        total_books: { $sum: 1 } // Contamos los documentos en cada categoría
      }
    }
  ]);
  
/*III) Listar el nombre y dirección entrega y el monto total (quantity * price) de sus
pedidos para un order_id dado */


/*Cada documento representa un pedido y contiene los detalles de los libros pedidos de forma anidada*/
/*
db.orders.insertMany([
    {
      _id: "order01",
      delivery_name: "John Doe",
      delivery_address: "123 Main Street",
      cc_name: "John Doe",
      cc_number: "1234-5678-9012-3456",
      cc_expiry: "12/25",
      order_details: [
        {
          book: { _id: "book01", title: "The Great Gatsby", author: "F. Scott Fitzgerald" },
          quantity: 2,
          price: 15.99
        },
        {
          book: { _id: "book02", title: "1984", author: "George Orwell" },
          quantity: 1,
          price: 12.99
        }
      ]
    }
  ]);
  */
  

  db.orders.aggregate([
    {
      $match: { _id: "order01" }
    },
    {
      $project: {
        delivery_name: 1,
        delivery_address: 1,
        total: {
          $sum: {
            $map: {
              input: "$order_details",
              as: "order_detail",
              in: { $multiply: ["$$order_detail.quantity", "$$order_detail.price"] }
            }
          }
        }
      }
    }
  ]);
  