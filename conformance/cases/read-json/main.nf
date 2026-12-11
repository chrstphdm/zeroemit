def readTile(f) {
    new groovy.json.JsonSlurper().parseText(f.text)
}

workflow {
    def a = readTile(file('map/tiles/A01.json'))
    println(a)
    println(a.pollutants.values().sum())
    println(a.pollutants.keySet())
    println(file('map/tiles/B01.json').name)
    println(readTile(file('map/tiles/B01.json')).pollutants)
    println(new groovy.json.JsonSlurper().parseText('[1, "two", true, null, {"k": [3]}]'))
    channel.of('A01', 'B01')
        .map { id -> [id, file("map/tiles/${id}.json")] }
        .map { id, f -> "${id}: ${readTile(f).terrain}" }
        .view()
}
