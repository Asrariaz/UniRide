@echo off
setlocal
cd /d "%~dp0"
title UniRide MongoDB Presentation

echo ==================================================
echo SHOW UNIRIDE DATABASE
echo ==================================================
echo Database statistics
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "printjson(db.stats())"

echo.
echo All collections
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "db.getCollectionNames().forEach(n=>print(n))"

echo.
echo Document counts
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "db.getCollectionNames().forEach(n=>print(n+': '+db[n].countDocuments()))"

echo.
echo Sample documents
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "db.getCollectionNames().forEach(n=>{print('\n['+n+']'); var p=n==='accounts'?{passwordHash:0}:n==='transportrecords'?{'data.receiptDataUrl':0}:{}; printjson(db[n].findOne({},p))})"

echo.
echo Index information
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "db.getCollectionNames().forEach(n=>{print('\n['+n+']'); printjson(db[n].getIndexes())})"

echo.
echo Important aggregation reports
mongosh "mongodb://127.0.0.1:27017/uniride" --quiet --eval "printjson(db.transportrecords.aggregate([{$match:{type:'students'}},{$group:{_id:'$data.area',count:{$sum:1}}},{$sort:{count:-1}}]).toArray()); printjson(db.reservations.aggregate([{$group:{_id:'$status',count:{$sum:1}}},{$sort:{_id:1}}]).toArray()); printjson(db.attendances.aggregate([{$group:{_id:'$status',count:{$sum:1}}},{$sort:{_id:1}}]).toArray())"

echo.
pause
