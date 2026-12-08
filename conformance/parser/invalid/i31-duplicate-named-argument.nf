workflow {
    channel.fromPath('map/terrain.csv').splitCsv(header: true, header: false).view()
}
