db.books.insertMany([
    {
      "_id": ObjectId("64e01"),
      "title": "Book 1",
      "author": "Author A",
      "price": 25.0,
      "category_id": ObjectId("cat01")
    },
    {
      "_id": ObjectId("64e02"),
      "title": "Book 2",
      "author": "Author B",
      "price": 30.0,
      "category_id": ObjectId("cat02")
    }
  ]);
  
db.categories.insertMany([
{
      "_id": ObjectId("cat01"),
      "category_name": "Science Fiction"
    },
    {
      "_id": ObjectId("cat02"),
      "category_name": "Fantasy"
    }
  ]);
  

b.orders.insertMany([
    {
      "_id": ObjectId("order01"),
      "delivery_name": "John Doe",
      "delivery_address": "456 Example St",
      "cc_name": "John Card",
      "cc_number": "1111-2222-3333-4444",
      "cc_expiry": "01/27",
      "order_details": [
        {
          "book_id": ObjectId("64e01"),
          "title": "Book 1",
          "author": "Author A",
          "quantity": 2,
          "price": 25.0
        },
        {
          "book_id": ObjectId("64e02"),
          "title": "Book 2",
          "author": "Author B",
          "quantity": 1,
          "price": 30.0
        }
      ]
    }
  ]);
  